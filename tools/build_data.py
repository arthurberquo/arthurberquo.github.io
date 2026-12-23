"""Build the data files behind the figures from the project folders.

    uv run --no-project --with duckdb --with pytz tools/build_data.py

It reads the raw files of the carbon study, the municipal table of the sanitation study and
the benchmark scores, and stops if the carbon averages do not match the published ones.
"""

import base64
import csv
import json
from pathlib import Path

import duckdb

SITE = Path(__file__).resolve().parents[1]
WORK = Path.home() / "Work"
CARBON = WORK / "portfolio/energia-global/data/raw"
SANITATION = WORK / "saneamento-saude-brasil/resultados/painel_municipal.csv"

# Lifecycle emission factors in gCO2eq/kWh, from ref/fatores_emissao.csv in hora-limpa.
FACTORS = {
    "Coal": 820, "Natural Gas": 490, "Petroleum": 650, "Nuclear": 12, "Hydro": 24,
    "Wind": 11, "Solar": 45, "Other": 230,
    "Solar with integrated battery storage": 45, "Geothermal": 38,
}
STORAGE = (
    "Battery storage", "Pumped storage", "Unknown energy storage", "Battery", "Solar Battery",
    "Pumped Storage",
)
BRAZIL_FUELS = {
    "Hidráulica": "Hydro", "Fotovoltaica": "Solar", "Eólica": "Wind", "Gás": "Natural Gas",
    "Nuclear": "Nuclear", "Carvão": "Coal", "Óleo Combustível": "Petroleum",
    "Óleo Diesel": "Petroleum", "Multi-Combustível Diesel/Óleo": "Petroleum",
}
ZONES = {
    "PJM": ("America/New_York", 344.9), "ISNE": ("America/New_York", 299.0),
    "NYIS": ("America/New_York", 267.2), "FPL": ("America/New_York", 333.8),
    "CISO": ("America/Los_Angeles", 239.7), "BPAT": ("America/Los_Angeles", 61.3),
    "ERCO": ("America/Chicago", 325.6), "MISO": ("America/Chicago", 417.6),
    "SE": ("America/Sao_Paulo", 59.9), "S": ("America/Sao_Paulo", 93.0),
    "N": ("America/Sao_Paulo", 133.5), "NE": ("America/Sao_Paulo", 34.6),
}
YEAR, DAYS = 2024, 366
SHOWN = {"CISO": "California", "ERCO": "Texas", "MISO": "US Midwest", "NE": "Northeast Brazil"}


def table(connection, name, rows, columns):
    connection.execute(f"CREATE TABLE {name} ({columns})")
    marks = ", ".join("?" * len(rows[0]))
    connection.executemany(f"INSERT INTO {name} VALUES ({marks})", rows)


def hourly(connection):
    table(connection, "factor", list(FACTORS.items()), "fuel VARCHAR, grams DOUBLE")
    table(connection, "fuel", list(BRAZIL_FUELS.items()), "local VARCHAR, fuel VARCHAR")
    table(connection, "zone", [(z, tz) for z, (tz, _) in ZONES.items()], "zone VARCHAR, tz VARCHAR")
    connection.execute(f"""
        CREATE TABLE generation AS
        SELECT respondent AS zone, "type-name" AS fuel, strptime(period, '%Y-%m-%dT%H') AS utc,
               try_cast(value AS DOUBLE) AS mwh
        FROM read_json('{CARBON}/eia/*.json', format = 'newline_delimited', columns = {{
            'period': 'VARCHAR', 'respondent': 'VARCHAR', 'type-name': 'VARCHAR',
            'value': 'VARCHAR'}})
        UNION ALL
        SELECT id_subsistema, coalesce(fuel.fuel, 'Other'), din_instante::TIMESTAMP + INTERVAL 3 HOUR,
               sum(try_cast(replace(val_geracao::VARCHAR, ',', '.') AS DOUBLE))
        FROM read_parquet('{CARBON}/ons_usina/*.parquet', union_by_name = true) AS plant
        LEFT JOIN fuel ON plant.nom_tipocombustivel = fuel.local
        WHERE id_subsistema <> 'SIN' GROUP BY ALL""")
    connection.execute(f"""
        CREATE TABLE hourly AS
        SELECT zone, timezone(tz, timezone('UTC', utc)) AS local_time,
               round(sum(mwh * grams) / sum(mwh), 1) AS grams, bool_and(grams IS NOT NULL) AS known
        FROM generation LEFT JOIN factor USING (fuel) JOIN zone USING (zone)
        WHERE mwh > 0 AND fuel NOT IN {STORAGE} GROUP BY ALL HAVING known""")
    found = dict(connection.execute(
        "SELECT zone, round(avg(grams), 1) FROM hourly WHERE year(local_time) BETWEEN 2023 AND 2025 GROUP BY 1"
    ).fetchall())
    wrong = {z: (found[z], mean) for z, (_, mean) in ZONES.items() if abs(found[z] - mean) > 0.05}
    if wrong:
        raise SystemExit(f"averages differ from the published study: {wrong}")


def write_hours(connection):
    """One byte per hour of the year, in units of 2 grams. 255 marks an hour with no data.

    2024 and not 2025: on December 16, 2025 the source changed how it reports California.
    Geothermal became its own category and gas fell by almost half overnight.
    """
    cells, regions = bytearray(), []
    for zone, name in SHOWN.items():
        year = bytearray([255] * 24 * DAYS)
        for day, hour, grams in connection.execute(
            """SELECT dayofyear(local_time) - 1, hour(local_time), avg(grams) FROM hourly
               WHERE zone = ? AND year(local_time) = ? GROUP BY ALL""", [zone, YEAR]).fetchall():
            year[day * 24 + hour] = min(254, round(grams / 2))
        mean = connection.execute(
            "SELECT avg(grams) FROM hourly WHERE zone = ? AND year(local_time) = ?", [zone, YEAR]).fetchone()[0]
        regions.append({"name": name, "mean": round(mean)})
        cells += year
    (SITE / "data/hours-2024.bin").write_bytes(cells)
    return regions


def day_curve(connection, year):
    rows = connection.execute(
        "SELECT hour(local_time), avg(grams) FROM hourly WHERE zone = 'MISO' AND year(local_time) = ? GROUP BY 1 ORDER BY 1",
        [year]).fetchall()
    return [round(grams, 1) for _, grams in rows]


def towns():
    """Sewage coverage and admission rate of each town, packed as pairs of bytes."""
    packed = bytearray()
    with SANITATION.open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            if row["ano"] != "2024" or not row["cobertura_adequada"] or not row["taxa_hidrica"]:
                continue
            coverage, rate = float(row["cobertura_adequada"]), float(row["taxa_hidrica"])
            packed += bytes([round(coverage * 255), round(min(1, (rate / 2000) ** 0.5) * 255)])
    return base64.b64encode(packed).decode()


def deciles():
    path = SANITATION.with_name("decis_2024.csv")
    with path.open(encoding="utf-8") as file:
        return [[round(float(r["cobertura_media"]), 3), round(float(r["taxa_100k"]), 1)]
                for r in csv.DictReader(file)]


def main():
    connection = duckdb.connect()
    hourly(connection)
    figures = {
        "regions": write_hours(connection),
        "midwest": {"2023": day_curve(connection, 2023), "2025": day_curve(connection, 2025)},
        "towns": towns(), "deciles": deciles(),
    }
    (SITE / "data/figures.json").write_text(json.dumps(figures, separators=(",", ":")) + "\n")
    print(figures["regions"], figures["midwest"], figures["deciles"], sep="\n")


if __name__ == "__main__":
    main()

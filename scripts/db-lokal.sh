#!/usr/bin/env bash
# Menyiapkan PostgreSQL di mesin pengembangan Linux: pengguna dan tiga database kosong.
# Aman dijalankan berulang. Yang sudah ada tidak diubah.
#   angkringan            untuk pnpm dev
#   angkringan_uji        untuk pnpm test:integration, isinya boleh dihapus kapan saja
#   angkringan_layar_uji  untuk pnpm test:e2e, isinya boleh dihapus kapan saja
set -euo pipefail

if ! pg_isready -q; then
  service postgresql start
  for _ in $(seq 20); do pg_isready -q && break; sleep 0.5; done
fi

sebagai_postgres() {
  if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else sudo -u postgres "$@"; fi
}
ada() { [ "$(sebagai_postgres psql -tAc "$1")" = 1 ]; }

# Kata sandi ini hanya untuk database lokal.
ada "SELECT 1 FROM pg_roles WHERE rolname = 'angkringan'" ||
  sebagai_postgres psql -qc "CREATE ROLE angkringan LOGIN PASSWORD 'angkringan'"

for nama in angkringan angkringan_uji angkringan_layar_uji; do
  ada "SELECT 1 FROM pg_database WHERE datname = '$nama'" || sebagai_postgres createdb -O angkringan "$nama"
  echo "siap: postgres://angkringan:angkringan@127.0.0.1:5432/$nama"
done

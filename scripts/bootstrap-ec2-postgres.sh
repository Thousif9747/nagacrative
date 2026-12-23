#!/usr/bin/env bash
set -euo pipefail

# Run on the NCK Ubuntu EC2 host after copying db/ and this script there.
# PostgreSQL remains on the local Unix socket; no public database port is needed.
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql

if ! id nck >/dev/null 2>&1; then
  sudo useradd --system --create-home --shell /usr/sbin/nologin nck
fi

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='nck'" | grep -qx 1; then
  sudo -u postgres createuser nck
fi
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='nck'" | grep -qx 1; then
  sudo -u postgres createdb --owner=nck nck
fi

sudo -u nck psql -v ON_ERROR_STOP=1 -d nck < db/001_studio.sql
sudo -u nck psql -v ON_ERROR_STOP=1 -d nck < db/002_customer_designs.sql
sudo -u nck psql -v ON_ERROR_STOP=1 -d nck -c "INSERT INTO studio_owners(email) VALUES ('nagacreatingking123@gmail.com') ON CONFLICT DO NOTHING"

echo 'NCK PostgreSQL schema ready; catalogue remains empty for approved product links.'

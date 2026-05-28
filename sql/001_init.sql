CREATE TYPE vehicle_type AS ENUM ('MOTORCYCLE', 'CAR', 'BUS');
CREATE TYPE spot_size AS ENUM ('SMALL', 'MEDIUM', 'LARGE');
CREATE TYPE parking_status AS ENUM ('ACTIVE', 'COMPLETED');

CREATE TABLE IF NOT EXISTS parking_floor (
  id BIGSERIAL PRIMARY KEY,
  floor_number INT NOT NULL UNIQUE,
  name VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS parking_spot (
  id BIGSERIAL PRIMARY KEY,
  floor_id BIGINT NOT NULL REFERENCES parking_floor(id) ON DELETE CASCADE,
  spot_code VARCHAR(32) NOT NULL UNIQUE,
  size spot_size NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_occupied BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_spot_availability ON parking_spot(size, is_active, is_occupied);

CREATE TABLE IF NOT EXISTS parking_ticket (
  id UUID PRIMARY KEY,
  vehicle_number VARCHAR(32) NOT NULL,
  vehicle_type vehicle_type NOT NULL,
  spot_id BIGINT NOT NULL REFERENCES parking_spot(id),
  entry_time TIMESTAMPTZ NOT NULL,
  exit_time TIMESTAMPTZ,
  status parking_status NOT NULL,
  fee_amount NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ticket_active ON parking_ticket(status, vehicle_number);

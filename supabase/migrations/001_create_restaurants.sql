CREATE TABLE restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  rating numeric(2, 1),
  address text NOT NULL,
  place_id text,
  source text NOT NULL DEFAULT 'apify',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_restaurants_is_active ON restaurants (is_active);
CREATE UNIQUE INDEX idx_restaurants_place_id ON restaurants (place_id) WHERE place_id IS NOT NULL;

ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active restaurants"
  ON restaurants
  FOR SELECT
  TO anon
  USING (is_active = true);

CREATE TABLE IF NOT EXISTS sales_leads (
  id SERIAL PRIMARY KEY,
  lead_number VARCHAR(32) UNIQUE,
  company_name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  email VARCHAR(160),
  phone VARCHAR(40) NOT NULL,
  industry VARCHAR(100),
  product_interest VARCHAR(120) NOT NULL,
  application TEXT,
  estimated_value NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (estimated_value >= 0),
  probability INTEGER NOT NULL DEFAULT 20 CHECK (probability BETWEEN 0 AND 100),
  stage VARCHAR(32) NOT NULL DEFAULT 'new' CHECK (stage IN ('new','contacted','qualified','proposal','negotiation','won','lost')),
  priority VARCHAR(16) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  source VARCHAR(80),
  next_follow_up_date DATE,
  expected_close_date DATE,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_leads_owner_stage ON sales_leads(owner_id, stage);
CREATE INDEX IF NOT EXISTS idx_sales_leads_follow_up ON sales_leads(next_follow_up_date) WHERE stage NOT IN ('won','lost');
CREATE INDEX IF NOT EXISTS idx_sales_leads_company ON sales_leads(company_name);

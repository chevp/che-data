CREATE INDEX IF NOT EXISTS idx_models_name          ON models(name);
CREATE INDEX IF NOT EXISTS idx_fields_model          ON fields(model_id);
CREATE INDEX IF NOT EXISTS idx_relationships_model   ON relationships(model_id);
CREATE INDEX IF NOT EXISTS idx_relationships_target  ON relationships(target);
CREATE INDEX IF NOT EXISTS idx_app_models_app        ON app_models(app_id);
CREATE INDEX IF NOT EXISTS idx_app_models_model      ON app_models(model_id);

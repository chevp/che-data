CREATE INDEX IF NOT EXISTS idx_entities_name           ON entities(name);
CREATE INDEX IF NOT EXISTS idx_fields_entity            ON fields(entity_id);
CREATE INDEX IF NOT EXISTS idx_relationships_entity     ON relationships(entity_id);
CREATE INDEX IF NOT EXISTS idx_relationships_target     ON relationships(target);
CREATE INDEX IF NOT EXISTS idx_app_entities_app         ON app_entities(app_id);
CREATE INDEX IF NOT EXISTS idx_app_entities_entity      ON app_entities(entity_id);

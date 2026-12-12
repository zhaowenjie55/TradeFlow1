-- Synthetic data for an isolated course demo database.
INSERT INTO gv_platform_item (platform, external_item_id, title, price, rating, reviews, attributes_jsonb)
VALUES
    ('AMAZON', 'final-demo-amz-01', 'Car Phone Mount', 19.99, 4.6, 420, '{"source":"course-demo","currency":"USD"}'),
    ('AMAZON', 'final-demo-amz-02', 'Car Phone Mount Magnetic', 24.99, 4.4, 250, '{"source":"course-demo","currency":"USD"}'),
    ('AMAZON', 'final-demo-amz-03', 'Car Phone Mount Vent Clip', 16.99, 4.2, 135, '{"source":"course-demo","currency":"USD"}'),
    ('1688', 'final-demo-cn-01', 'Car Phone Mount 车载手机支架', 18.00, NULL, NULL, '{"source":"course-demo","currency":"CNY"}'),
    ('1688', 'final-demo-cn-02', 'Car Phone Mount Magnetic 磁吸车载支架', 25.00, NULL, NULL, '{"source":"course-demo","currency":"CNY"}')
ON CONFLICT (platform, external_item_id) DO NOTHING;

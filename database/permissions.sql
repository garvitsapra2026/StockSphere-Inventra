USE stocksphere;
-- Run as a database administrator. Replace the password before execution.
CREATE USER IF NOT EXISTS 'stocksphere_app'@'localhost' IDENTIFIED BY 'ChangeThis_StrongPassword_123!';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON stocksphere.* TO 'stocksphere_app'@'localhost';
REVOKE DROP, ALTER, CREATE ON stocksphere.* FROM 'stocksphere_app'@'localhost';
FLUSH PRIVILEGES;

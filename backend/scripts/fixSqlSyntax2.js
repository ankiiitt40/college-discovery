const fs = require('fs');

let sql = fs.readFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', 'utf8');

sql = sql.replace("RETURNS TRIGGER AS $\r\nDECLARE", "RETURNS TRIGGER AS $$\r\nDECLARE");
sql = sql.replace("RETURNS TRIGGER AS $\nDECLARE", "RETURNS TRIGGER AS $$\nDECLARE");
sql = sql.replace("END;\r\n$ LANGUAGE plpgsql", "END;\r\n$$ LANGUAGE plpgsql");
sql = sql.replace("END;\n$ LANGUAGE plpgsql", "END;\n$$ LANGUAGE plpgsql");

// In case there are multiple occurrences:
while (sql.includes("RETURNS TRIGGER AS $")) {
  sql = sql.replace("RETURNS TRIGGER AS $", "RETURNS TRIGGER AS $$");
}
while (sql.includes("END;\n$ LANGUAGE") || sql.includes("END;\r\n$ LANGUAGE")) {
  sql = sql.replace("END;\r\n$ LANGUAGE", "END;\r\n$$ LANGUAGE");
  sql = sql.replace("END;\n$ LANGUAGE", "END;\n$$ LANGUAGE");
}

fs.writeFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', sql, 'utf8');
console.log('Replaced all single dollar quotes');

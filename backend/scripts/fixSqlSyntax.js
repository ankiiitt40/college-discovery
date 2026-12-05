const fs = require('fs');

let sql = fs.readFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', 'utf8');

// Replace invalid single-dollar delimiters with double-dollar $$
sql = sql.replace(
  /RETURNS TRIGGER AS \$\nDECLARE([\s\S]*?)END;\n\$ LANGUAGE plpgsql/g,
  'RETURNS TRIGGER AS $$\nDECLARE$1END;\n$$ LANGUAGE plpgsql'
);

fs.writeFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', sql, 'utf8');
console.log('Successfully fixed SQL dollar-quote syntax in migration 0005');

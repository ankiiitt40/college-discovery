const fs = require('fs');

let s = fs.readFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', 'utf8');

s = s.split('RETURNS TRIGGER AS $\n').join('RETURNS TRIGGER AS $$\n');
s = s.split('RETURNS TRIGGER AS $\r\n').join('RETURNS TRIGGER AS $$\r\n');
s = s.split('\n$ LANGUAGE plpgsql').join('\n$$ LANGUAGE plpgsql');
s = s.split('\r\n$ LANGUAGE plpgsql').join('\r\n$$ LANGUAGE plpgsql');

fs.writeFileSync('backend/supabase/migrations/0005_security_and_verification_hardening.sql', s, 'utf8');

const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('RETURNS TRIGGER AS') || l.includes('LANGUAGE plpgsql')) {
    console.log((i + 1) + ': ' + l.trim());
  }
});

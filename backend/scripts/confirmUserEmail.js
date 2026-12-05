const fs = require('fs');
const path = require('path');

const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
    env[key] = val;
  }
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function confirmEmail() {
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error('Error listing users:', error);
    return;
  }
  
  const user = data.users.find(u => u.email === 'sv5001271@gmail.com');
  console.log('User status before:', user ? { id: user.id, email: user.email, confirmed: Boolean(user.email_confirmed_at) } : 'NOT_FOUND');

  if (user) {
    const { data: updated, error: updateErr } = await supabase.auth.admin.updateUserById(user.id, {
      email_confirm: true
    });
    if (updateErr) {
      console.error('Failed to confirm:', updateErr);
    } else {
      console.log('Email confirmed successfully for sv5001271@gmail.com!');
    }
  }
}

confirmEmail();

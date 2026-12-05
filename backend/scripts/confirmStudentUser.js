const fs = require('fs');
const path = require('path');
const envFile = fs.readFileSync(path.join(__dirname, '../../frontend/.env.local'), 'utf8');
const env = {};
envFile.split('\n').forEach(l => {
  const p = l.split('=');
  if (p.length >= 2) env[p[0].trim()] = p.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
});

const { createClient } = require(path.join(__dirname, '../../frontend/node_modules/@supabase/supabase-js'));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function setStudentPassword() {
  const email = 'sv5001271@gmail.com';
  const pwd = 'Ankit@11072004';
  const { data: userList } = await supabase.auth.admin.listUsers();
  const u = userList.users.find(x => x.email === email);
  if (u) {
    const { error } = await supabase.auth.admin.updateUserById(u.id, {
      password: pwd,
      email_confirm: true,
      user_metadata: { full_name: 'Ankit Vishwakarma' }
    });
    if (error) console.error('Error:', error);
    else console.log(`SUCCESS: ${email} password set to ${pwd} & email confirmed!`);
  }
}

setStudentPassword();

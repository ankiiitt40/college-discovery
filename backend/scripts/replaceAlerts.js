const fs = require('fs');

// 1. Patch frontend/src/app/admin/administrators/page.tsx
let adminList = fs.readFileSync('frontend/src/app/admin/administrators/page.tsx', 'utf8');
if (!adminList.includes('useToast')) {
  adminList = adminList.replace("import { authFetch } from '@/lib/authFetch';", "import { authFetch } from '@/lib/authFetch';\nimport { useToast } from '@/components/Toast';");
  adminList = adminList.replace("export default function AdministratorsPage() {", "export default function AdministratorsPage() {\n  const { toast, success, error } = useToast();");
  adminList = adminList.replace("alert('Forbidden: Only Super Admin can revoke administrative access.');", "error('Forbidden: Only Super Admin can revoke administrative access.');");
  fs.writeFileSync('frontend/src/app/admin/administrators/page.tsx', adminList, 'utf8');
  console.log('Patched administrators/page.tsx with useToast');
}

// 2. Patch frontend/src/app/admin/page.tsx
let adminPage = fs.readFileSync('frontend/src/app/admin/page.tsx', 'utf8');
if (!adminPage.includes('useToast')) {
  adminPage = adminPage.replace("import { authFetch } from '@/lib/authFetch';", "import { authFetch } from '@/lib/authFetch';\nimport { useToast } from '@/components/Toast';");
  adminPage = adminPage.replace("export default function AdminDashboardPage() {", "export default function AdminDashboardPage() {\n  const { toast, success, error, warning } = useToast();");
}

adminPage = adminPage.replace("alert(data.message || 'Role updated');", "success(data.message || 'Role updated successfully');");
adminPage = adminPage.replace("alert(data.error || 'Failed to update role');", "error(data.error || 'Failed to update role');");
adminPage = adminPage.replace("alert(err.message || 'Error promoting user');", "error(err.message || 'Error promoting user');");
adminPage = adminPage.replace("alert('Failed to archive college');", "error('Failed to archive college');");
adminPage = adminPage.replace("alert('Failed to save college');", "error('Failed to save college');");
adminPage = adminPage.replace("alert('Failed to save programme');", "error('Failed to save programme');");
adminPage = adminPage.replace("alert('Please create at least one programme under this college first.');", "warning('Please create at least one programme under this college first.');");
adminPage = adminPage.replace("alert('Failed to save cutoff');", "error('Failed to save cutoff');");
adminPage = adminPage.replace("alert('Please select a college with valid programmes.');", "warning('Please select a college with valid programmes.');");
adminPage = adminPage.replace("alert('Failed to save cycle');", "error('Failed to save cycle');");
adminPage = adminPage.replace("alert('Failed to save ticker');", "error('Failed to save ticker');");
adminPage = adminPage.replace("alert('Failed to delete ticker');", "error('Failed to delete ticker');");
adminPage = adminPage.replace("alert('Failed to update lead status');", "error('Failed to update lead status');");

fs.writeFileSync('frontend/src/app/admin/page.tsx', adminPage, 'utf8');
console.log('Patched admin/page.tsx with useToast');

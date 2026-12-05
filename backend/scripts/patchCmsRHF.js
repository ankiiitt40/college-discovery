const fs = require('fs');
const filePath = 'frontend/src/app/admin/cms/editor/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';`;

const newHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const cmsSectionSchema = z.object({
  badge: z.string().optional(),
  headline_primary: z.string().min(2, 'Headline must be at least 2 characters'),
  headline_italic: z.string().optional(),
  supporting_text: z.string().min(10, 'Supporting text must be at least 10 characters'),
  search_placeholder: z.string().optional(),
});`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldHeader = oldHeader.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldHeader)) {
  const updated = normalizedContent.replace(normalizedOldHeader, newHeader);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully added react-hook-form and zodResolver to admin/cms/editor/page.tsx');
} else {
  console.error('Failed to match CMS editor header');
}

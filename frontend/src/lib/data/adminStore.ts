import { CollegeWithDetails } from '@/types/database.types';
import { BENCHMARK_COLLEGES } from './benchmarkData';

export interface LeadRecord {
  id: string;
  studentName: string;
  phone: string;
  email: string | null;
  collegeId: string;
  collegeName: string;
  programmeId: string;
  programmeName: string;
  exam: string;
  score: number | null;
  status: 'New' | 'Contacted' | 'Interested' | 'Applied' | 'Admitted' | 'Junk';
  ttpConsent: boolean;
  partnerConsent: boolean;
  counselorNotes?: string;
  createdAt: string;
}

// Global persistent state in memory during server run
let collegesStore: CollegeWithDetails[] = [...BENCHMARK_COLLEGES];

let leadsStore: LeadRecord[] = [
  {
    id: 'lead-1',
    studentName: 'Aarav Mehta',
    phone: '+919820112233',
    email: 'aarav.mehta@gmail.com',
    collegeId: '33333333-3333-3333-3333-333333333333',
    collegeName: 'Prin. L.N. Welingkar Institute (WeSchool)',
    programmeId: '33333333-bbbb-3333-bbbb-333333333333',
    programmeName: 'Post Graduate Diploma in Management (PGDM Flagship)',
    exam: 'MAH MBA CET',
    score: 91.4528191,
    status: 'New',
    ttpConsent: true,
    partnerConsent: true,
    counselorNotes: 'Candidate interested in Business Design specialization. Called on 26 Nov.',
    createdAt: '2024-11-27T08:30:00Z',
  },
  {
    id: 'lead-2',
    studentName: 'Priya Sharma',
    phone: '+919876543210',
    email: 'priya.sharma@yahoo.com',
    collegeId: '44444444-4444-4444-4444-444444444444',
    collegeName: 'N.L. Dalmia Institute of Management Studies',
    programmeId: '44444444-aaaa-4444-aaaa-444444444444',
    programmeName: 'PGDM Finance & Bloomberg Lab',
    exam: 'CAT',
    score: 78.2,
    status: 'Contacted',
    ttpConsent: true,
    partnerConsent: true,
    counselorNotes: 'Targeting Finance domain. Sent Bloomberg Lab webinar link.',
    createdAt: '2024-11-26T14:15:00Z',
  },
  {
    id: 'lead-3',
    studentName: 'Rohan Deshmukh',
    phone: '+919819283746',
    email: 'rohan.deshmukh@gmail.com',
    collegeId: '55555555-5555-5555-5555-555555555555',
    collegeName: 'Department of Management Sciences (PUMBA Pune)',
    programmeId: '55555555-aaaa-5555-aaaa-555555555555',
    programmeName: 'MBA (Pune University)',
    exam: 'MAH MBA CET',
    score: 98.412891,
    status: 'Interested',
    ttpConsent: true,
    partnerConsent: false,
    counselorNotes: 'Pune domicile (Home University). Evaluating CAP Round 1 options.',
    createdAt: '2024-11-25T11:00:00Z',
  },
  {
    id: 'lead-4',
    studentName: 'Ananya Patil',
    phone: '+919833445566',
    email: 'ananya.p@gmail.com',
    collegeId: '11111111-1111-1111-1111-111111111111',
    collegeName: 'Jamnalal Bajaj Institute of Management Studies (JBIMS)',
    programmeId: '11111111-aaaa-1111-aaaa-111111111111',
    programmeName: 'Master of Management Studies (MMS)',
    exam: 'MAH MBA CET',
    score: 99.9142831,
    status: 'Applied',
    ttpConsent: true,
    partnerConsent: false,
    counselorNotes: 'Scored 99.91 in CET. Direct CAP Round 1 guidance required.',
    createdAt: '2024-11-24T16:45:00Z',
  },
];

// Helper functions for Colleges CRUD
export function getAllColleges() {
  return collegesStore;
}

export function getCollegeById(id: string) {
  return collegesStore.find((c) => c.id === id);
}

export function saveCollege(collegeData: Partial<CollegeWithDetails>) {
  if (collegeData.id) {
    // Update existing
    const idx = collegesStore.findIndex((c) => c.id === collegeData.id);
    if (idx !== -1) {
      collegesStore[idx] = {
        ...collegesStore[idx],
        ...collegeData,
        updated_at: new Date().toISOString(),
      } as CollegeWithDetails;
      return collegesStore[idx];
    }
  }

  // Create new
  const newId = crypto.randomUUID();
  const slug = collegeData.name
    ? collegeData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')
    : `college-${Date.now()}`;

  const newCollege: CollegeWithDetails = {
    id: newId,
    name: collegeData.name || 'New MBA CET College',
    slug: collegeData.slug || slug,
    short_code: collegeData.short_code || collegeData.name?.substring(0, 5) || 'MBA',
    city: collegeData.city || 'Mumbai',
    state: collegeData.state || 'Maharashtra',
    logo_url: collegeData.logo_url || null,
    banner_url: collegeData.banner_url || null,
    accreditation: collegeData.accreditation || 'AICTE Approved, DTE Maharashtra',
    is_featured: collegeData.is_featured ?? false,
    status: collegeData.status || 'published',
    ttp_take_strengths: collegeData.ttp_take_strengths || ['Good industry interface', 'High CET merit intake'],
    ttp_take_considerations: collegeData.ttp_take_considerations || ['Check hostel facilities', 'CAP Round merit'],
    youtube_video_ids: collegeData.youtube_video_ids || [],
    website_url: collegeData.website_url || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    programmes: collegeData.programmes || [
      {
        id: crypto.randomUUID(),
        college_id: newId,
        name: 'Master of Management Studies (MMS)',
        slug: 'mms',
        degree_type: 'MMS',
        admission_route: 'CAP',
        duration_months: 24,
        seats_intake: 120,
        status: 'published',
        total_fees_inr: 450000,
        annual_fees_inr: 225000,
        hostel_fees_per_year_inr: null,
        fees_academic_year: '2024-2026',
        fees_source_url: 'https://cetcell.mahacet.org',
        fees_verified_at: new Date().toISOString(),
        fees_verification_status: 'verified',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        cutoffs: [
          {
            id: crypto.randomUUID(),
            programme_id: 'sample',
            academic_year: '2024',
            entrance_exam: 'MAH MBA CET',
            cap_round: 1,
            category: 'OPEN',
            candidature_type: 'MH State',
            university_quota: 'Home University (HU)',
            seat_type: 'GOPENS',
            percentile_cutoff: 95.0,
            merit_rank_cutoff: 2500,
            source_url: null,
            verified_at: null,
            verification_status: 'verified',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        admission_cycles: [],
        placement_report: {
          id: crypto.randomUUID(),
          college_id: newId,
          programme_id: null,
          is_programme_specific: true,
          batch_year: '2023-2024',
          avg_salary_lpa: 8.5,
          highest_salary_lpa: 16.0,
          median_salary_lpa: 8.0,
          placement_percentage: 90,
          top_recruiters: ['HDFC Bank', 'ICICI Bank', 'Deloitte', 'Tata'],
          source_url: null,
          verified_at: null,
          verification_status: 'verified',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      },
    ],
  };

  collegesStore.unshift(newCollege);
  return newCollege;
}

export function deleteCollege(id: string) {
  const initialLen = collegesStore.length;
  collegesStore = collegesStore.filter((c) => c.id !== id);
  return collegesStore.length < initialLen;
}

// Helper functions for Leads & Audit
export function getAllLeads() {
  return leadsStore;
}

export function addLead(lead: Omit<LeadRecord, 'id' | 'createdAt'>) {
  const newLead: LeadRecord = {
    ...lead,
    id: `lead-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  leadsStore.unshift(newLead);
  return newLead;
}

export function updateLeadStatus(id: string, status: LeadRecord['status'], counselorNotes?: string) {
  const lead = leadsStore.find((l) => l.id === id);
  if (lead) {
    lead.status = status;
    if (counselorNotes !== undefined) {
      lead.counselorNotes = counselorNotes;
    }
    return lead;
  }
  return null;
}

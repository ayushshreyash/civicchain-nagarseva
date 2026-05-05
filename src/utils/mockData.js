// Mock Firestore data - replace with real Firebase queries

export const PROJECTS = [
  { id: "p1", title: "NH-44 Road Widening — Sector 7", ward: "Sector 7", status: "In Progress", budget: 4500000, spent: 2100000, contractor: "Suresh Constructions", startDate: "2024-01-15", endDate: "2024-08-30", lat: 28.635, lng: 77.224, category: "Road", progress: 52, bids: 3 },
  { id: "p2", title: "Nagar Park Beautification", ward: "Civil Lines", status: "Tendered", budget: 1200000, spent: 0, contractor: null, startDate: "2024-03-01", endDate: "2024-06-30", lat: 28.641, lng: 77.231, category: "Park", progress: 0, bids: 5 },
  { id: "p3", title: "Storm Water Drain — Ward 12", ward: "Ward 12", status: "Completed", budget: 800000, spent: 790000, contractor: "BuildRight Ltd", startDate: "2023-09-01", endDate: "2024-01-20", lat: 28.629, lng: 77.219, category: "Drainage", progress: 100, bids: 2 },
  { id: "p4", title: "Solar Street Lights — Phase 2", ward: "Rajouri Garden", status: "Approved", budget: 2200000, spent: 0, contractor: null, startDate: "2024-04-01", endDate: "2024-09-30", lat: 28.648, lng: 77.213, category: "Electricity", progress: 0, bids: 1 },
  { id: "p5", title: "Community Toilet Block — Slum Area C", ward: "Zone C", status: "In Progress", budget: 650000, spent: 310000, contractor: "Suresh Constructions", startDate: "2024-02-10", endDate: "2024-05-15", lat: 28.622, lng: 77.228, category: "Sanitation", progress: 68, bids: 4 },
  { id: "p6", title: "Footpath Repair — MG Road", ward: "Central", status: "In Progress", budget: 350000, spent: 180000, contractor: "RoadMaster Co", startDate: "2024-03-10", endDate: "2024-04-30", lat: 28.633, lng: 77.238, category: "Road", progress: 45, bids: 2 },
];

export const COMPLAINTS = [
  { id: "c1", uid: "uid_citizen_01", title: "Pothole on Main Street near Bus Stop 14", category: "Road", status: "Open", priority: "High", date: "2024-03-10", ward: "Sector 7", upvotes: 23, description: "Large pothole causing accidents", lat: 28.636, lng: 77.225 },
  { id: "c2", uid: "uid_citizen_01", title: "Broken streetlight near School #4", category: "Electricity", status: "In Review", priority: "Medium", date: "2024-03-08", ward: "Civil Lines", upvotes: 11, description: "Streetlight broken for 2 weeks", lat: 28.640, lng: 77.229 },
  { id: "c3", uid: "uid_citizen_02", title: "Garbage not collected for 5 days", category: "Sanitation", status: "Resolved", priority: "High", date: "2024-03-05", ward: "Ward 12", upvotes: 45, description: "No garbage collection since Monday", lat: 28.630, lng: 77.220 },
  { id: "c4", uid: "uid_citizen_03", title: "Waterlogging in Colony B during rains", category: "Drainage", status: "Open", priority: "High", date: "2024-03-12", ward: "Zone C", upvotes: 67, description: "Severe waterlogging blocks entire road", lat: 28.623, lng: 77.227 },
];

export const IDEAS = [
  { id: "i1", uid: "uid_citizen_01", title: "Install CCTV cameras at busy crossings", category: "Safety", votes: 89, status: "Under Review", date: "2024-02-20" },
  { id: "i2", uid: "uid_citizen_02", title: "Community vegetable market near park", category: "Commerce", votes: 134, status: "Approved", date: "2024-02-15" },
  { id: "i3", uid: "uid_citizen_03", title: "Cycle lanes on college road", category: "Transport", votes: 212, status: "Under Review", date: "2024-03-01" },
  { id: "i4", uid: "uid_citizen_01", title: "Free Wi-Fi in public parks", category: "Technology", votes: 178, status: "Proposed", date: "2024-03-05" },
];

export const BIDS = [
  { id: "b1", projectId: "p2", contractorId: "uid_cont_01", amount: 1150000, timeline: "85 days", status: "Pending", submitted: "2024-03-14", note: "Will use eco-friendly materials" },
  { id: "b2", projectId: "p4", contractorId: "uid_cont_01", amount: 2100000, timeline: "160 days", status: "Under Review", submitted: "2024-03-10", note: "10-year warranty on all fixtures" },
];

export const PROGRESS_REPORTS = [
  { id: "pr1", projectId: "p1", contractorId: "uid_cont_01", date: "2024-03-15", note: "Foundation work 60% complete", imageUrl: null, lat: 28.635, lng: 77.224, stage: "Foundation" },
  { id: "pr2", projectId: "p5", contractorId: "uid_cont_01", date: "2024-03-12", note: "Wall construction started", imageUrl: null, lat: 28.622, lng: 77.228, stage: "Construction" },
];

export const STATS = {
  totalBudget: 9700000,
  totalSpent: 3380000,
  activeProjects: 4,
  completedProjects: 1,
  openComplaints: 2,
  resolvedComplaints: 1,
  citizensEngaged: 4821,
  contractorsRegistered: 12,
  monthlyBudget: [
    { month: "Oct", allocated: 800000, spent: 750000 },
    { month: "Nov", allocated: 950000, spent: 920000 },
    { month: "Dec", allocated: 1100000, spent: 1050000 },
    { month: "Jan", allocated: 1200000, spent: 980000 },
    { month: "Feb", allocated: 1400000, spent: 1100000 },
    { month: "Mar", allocated: 1500000, spent: 890000 },
  ],
  categoryBudget: [
    { cat: "Road", value: 4850000 },
    { cat: "Drainage", value: 800000 },
    { cat: "Park", value: 1200000 },
    { cat: "Electricity", value: 2200000 },
    { cat: "Sanitation", value: 650000 },
  ],
  complaintsByCategory: [
    { cat: "Road", count: 45 },
    { cat: "Electricity", count: 23 },
    { cat: "Drainage", count: 31 },
    { cat: "Sanitation", count: 29 },
    { cat: "Water", count: 18 },
  ],
};

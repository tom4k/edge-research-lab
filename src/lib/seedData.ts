import { LabData } from './types';

export const seedData: LabData = {
  settings: {
    labName: 'PULSE Lab',
    shortName: 'PULSE',
    subtitle: 'Pervasive Ubiquitous Learning Systems for Everyone',
    tagline: 'Distributed intelligence with a pulse for people',
    heroTitle: 'Distributed intelligence with a pulse for people',
    heroDescription: 'PULSE is a research lab at IIIT Kottayam. We make phones, sensors and small machines learn and work together.',
    description: 'A research lab for edge, cloud and AI systems that serve people.',
    email: 'pulselab@iiitkottayam.ac.in',
    phone: '+91 00000 00000',
    location: 'Department of Computer Science and Engineering, IIIT Kottayam',
    website: 'https://www.iiitkottayam.ac.in/',
    themePreset: 'cyber-blue',
    themeMode: 'light',
    activePages: {
      research: true,
      people: true,
      publications: true,
      patents: true,
      gallery: true,
      projects: true,
      news: true,
      contact: true
    }
  },
  stats: [
    { value: '4+', label: 'Peer-reviewed publications' },
    { value: '5', label: 'Active researchers' },
    { value: '3', label: 'Research projects' },
    { value: '3', label: 'Patents' }
  ],
  research: [
    { id: 'res-1', title: 'Edge', icon: 'Edge', description: 'Services that run on roadside units, drones and small devices, close to where the data is made.', tags: ['Vehicles', 'Drones', 'Small devices'] },
    { id: 'res-2', title: 'Cloud', icon: 'Cloud', description: 'Sharing work across cloud and fog machines, so services keep running when parts of them fail.', tags: ['Fog', 'Scheduling', 'Resilience'] },
    { id: 'res-3', title: 'AI', icon: 'AI', description: 'Training and running models on devices with little power, memory or network.', tags: ['TinyML', 'Federated learning'] },
    { id: 'res-4', title: 'Community', icon: 'Community', description: 'Putting it to use in health, energy and language, where people feel the difference.', tags: ['Health', 'Energy', 'Language'] }
  ],
  people: [
    { id: 'ppl-1', name: 'Dr. Ananya Rao', role: 'Lab Director', group: 'Faculty', bio: 'Leads research in distributed optimization, edge intelligence, and dependable computing.', interests: 'Edge computing, distributed systems, reinforcement learning', email: 'ananya.rao@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample1', linkedin: 'https://linkedin.com/in/ananya-rao' },
    { id: 'ppl-2', name: 'Arjun Menon', role: 'Research Scholar', group: 'Researchers', bio: 'Works on UAV-assisted vehicular edge computing and service orchestration.', interests: 'VEC, UAV computing, Lyapunov optimization', email: 'arjun.menon@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample2', linkedin: 'https://linkedin.com/in/arjun-menon' },
    { id: 'ppl-3', name: 'Nisha Thomas', role: 'Research Scholar', group: 'Researchers', bio: 'Studies privacy-preserving collaborative learning across heterogeneous edge devices.', interests: 'Federated learning, privacy, TinyML', email: 'nisha.thomas@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample3', linkedin: 'https://linkedin.com/in/nisha-thomas' },
    { id: 'ppl-4', name: 'Rahul Das', role: 'Project Associate', group: 'Project Staff', bio: 'Builds testbeds for cloud–edge orchestration, observability, and model serving.', interests: 'Kubernetes, MLOps, distributed platforms', email: 'rahul.das@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample4', linkedin: 'https://linkedin.com/in/rahul-das' },
    { id: 'ppl-5', name: 'Meera Iyer', role: 'Graduate Researcher', group: 'Students', bio: 'Explores adaptive placement strategies for latency-sensitive IoT applications.', interests: 'IoT, service placement, multi-objective optimization', email: 'meera.iyer@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample5', linkedin: 'https://linkedin.com/in/meera-iyer' },
    { id: 'ppl-6', name: 'Kevin Joseph', role: 'Alumnus', group: 'Alumni', bio: 'Former lab member working on resilient distributed infrastructure.', interests: 'Fault tolerance, distributed storage', email: 'kevin.joseph@example.edu', image: '', scholarUrl: 'https://scholar.google.com/citations?user=sample6', linkedin: 'https://linkedin.com/in/kevin-joseph' }
  ],
  publications: [
    { id: 'pub-1', title: 'Online UAV Lifetime-Aware Service Provisioning and Orchestration in Vehicular Edge Computing', authors: 'A. Menon, A. Rao', venue: 'Journal manuscript', year: '2026', type: 'Journal', doi: '', featured: true, isLabRelevant: true, personId: 'ppl-2' },
    { id: 'pub-2', title: 'Adaptive Service Placement for Heterogeneous Edge Environments using Reinforcement Learning', authors: 'N. Thomas, A. Rao', venue: 'International Conference on Distributed Computing Systems', year: '2025', type: 'Conference', doi: '10.0000/example.2025.001', featured: true, isLabRelevant: true, personId: 'ppl-3' },
    { id: 'pub-3', title: 'Workload-Aware Orchestration across Cloud and Edge Resources', authors: 'R. Das, M. Iyer, A. Rao', venue: 'Future Generation Computer Systems', year: '2025', type: 'Journal', doi: '10.0000/example.2025.002', featured: false, isLabRelevant: true, personId: 'ppl-4' },
    { id: 'pub-4', title: 'Energy-Efficient Inference on Resource-Constrained Edge Devices', authors: 'M. Iyer, N. Thomas', venue: 'IEEE Edge Computing Workshop', year: '2024', type: 'Conference', doi: '', featured: false, isLabRelevant: true, personId: 'ppl-5' }
  ],
  patents: [
    {
      id: 'pat-1',
      title: 'Dynamic Resource Allocation and Adaptive Task Migration System for Mobile Edge Nodes',
      inventors: 'Dr. Ananya Rao, Arjun Menon',
      patentNumber: 'US 11,842,109 B2',
      jurisdiction: 'United States Patent and Trademark Office (USPTO)',
      year: '2025',
      status: 'Granted',
      summary: 'A method and system for dynamic workload partitioning and low-latency task migration across heterogeneous mobile edge servers.',
      url: 'https://patents.google.com'
    },
    {
      id: 'pat-2',
      title: 'Ultra-Low-Latency Multi-UAV Cooperative Edge Computing Infrastructure and Protocol',
      inventors: 'Dr. Ananya Rao, Nisha Thomas, Rahul Das',
      patentNumber: 'IN 202541012345 A',
      jurisdiction: 'Indian Patent Office (IPO)',
      year: '2025',
      status: 'Published',
      summary: 'An aerial edge computing framework utilizing autonomous UAV swarms for dynamic coverage and high-throughput data processing.',
      url: 'https://ipindia.gov.in'
    },
    {
      id: 'pat-3',
      title: 'Energy-Aware Distributed Model Partitioning for Resource-Constrained TinyML Devices',
      inventors: 'Meera Iyer, Dr. Ananya Rao',
      patentNumber: 'US 12,019,542 B1',
      jurisdiction: 'United States Patent and Trademark Office (USPTO)',
      year: '2026',
      status: 'Granted',
      summary: 'A adaptive neural network pruning and layer-wise offloading mechanism tailored for battery-operated micro-edge devices.',
      url: 'https://patents.google.com'
    }
  ],
  projects: [
    { id: 'proj-1', title: 'Lifetime-Aware UAV Edge Orchestration', summary: 'Dynamic deployment and migration strategies for aerial edge servers under finite energy and mobility constraints.', status: 'Ongoing', lead: 'Dr. Ananya Rao', funding: 'Institutional Research Grant', start: '2025', end: '2027', tags: ['UAV', 'VEC', 'Optimization'] },
    { id: 'proj-2', title: 'Federated Intelligence for Edge IoT', summary: 'Privacy-preserving collaborative learning for heterogeneous and intermittently connected IoT devices.', status: 'Ongoing', lead: 'Dr. Ananya Rao', funding: 'National Research Programme', start: '2024', end: '2027', tags: ['Federated Learning', 'IoT'] },
    { id: 'proj-3', title: 'Cloud–Edge MLOps Testbed', summary: 'A reproducible platform for training, deploying, monitoring, and updating ML models across edge clusters.', status: 'Completed', lead: 'Rahul Das', funding: 'Lab Infrastructure Grant', start: '2023', end: '2025', tags: ['MLOps', 'Kubernetes'] }
  ],
  news: [
    { id: 'news-1', title: 'New edge orchestration testbed commissioned', date: '2026-06-18', category: 'Lab Update', summary: 'The lab has expanded its experimental infrastructure with edge boards, GPU nodes, and network emulation facilities.' },
    { id: 'news-2', title: 'Research scholar presents work on vehicular edge computing', date: '2026-05-03', category: 'Presentation', summary: 'The work examines service placement and migration across fixed and aerial edge servers.' },
    { id: 'news-3', title: 'Applications invited for student research internships', date: '2026-04-12', category: 'Opportunity', summary: 'Openings are available in edge AI, distributed systems, and reinforcement learning.' }
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Autonomous Edge Cluster & Hardware Rig',
      imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=2000&q=85',
      category: 'Research Equipment',
      date: '2026-05-14',
      caption: 'Rack-mounted heterogeneous edge nodes, Jetson clusters, and low-power microservers running federated orchestration experiments.'
    },
    {
      id: 'gal-2',
      title: 'UAV Field Trials & Aerial Edge Testbed',
      imageUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=2000&q=85',
      category: 'Field Trials',
      date: '2026-04-20',
      caption: 'Outdoor flight evaluation of aerial edge server lifetime optimization and energy-aware dynamic task offloading.'
    },
    {
      id: 'gal-3',
      title: 'Collaborative Lab Hackathon & System Demo',
      imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=2000&q=85',
      category: 'Lab Life',
      date: '2026-03-12',
      caption: 'PhD scholars and graduate researchers benchmarking decentralized consensus mechanisms during the quarterly lab hackathon.'
    },
    {
      id: 'gal-4',
      title: 'International Edge Computing Conference',
      imageUrl: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=2000&q=85',
      category: 'Conferences',
      date: '2026-02-18',
      caption: 'Keynote presentation and technical paper dissemination at the flagship edge systems conference.'
    },
    {
      id: 'gal-5',
      title: 'Embedded TinyML Sensor Node Prototyping',
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=2000&q=85',
      category: 'Research Equipment',
      date: '2026-01-29',
      caption: 'Soldering and hardware-in-the-loop validation of custom MCU boards designed for ultra-low power distributed inference.'
    },
    {
      id: 'gal-6',
      title: 'Vehicular Edge & Connected Mobility Test',
      imageUrl: 'https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=2000&q=85',
      category: 'Field Trials',
      date: '2025-11-15',
      caption: 'Real-world vehicular telemetry and low-latency Roadside Unit (RSU) communication trial.'
    },
    {
      id: 'gal-7',
      title: 'Annual Research Symposium & Poster Session',
      imageUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=2000&q=85',
      category: 'Events',
      date: '2025-10-05',
      caption: 'Interactive poster displays and peer reviews with visiting scholars and industry research partners.'
    },
    {
      id: 'gal-8',
      title: 'Robotics & Vision Edge Computing Bench',
      imageUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=2000&q=85',
      category: 'Lab Life',
      date: '2025-08-22',
      caption: 'Testing real-time SLAM and computer vision models running directly on robotic platforms.'
    }
  ]
};

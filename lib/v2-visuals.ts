/*
 * Staging redesign: the cartoon illustrations of the current site are shown as professional photos
 * (Unsplash License: free for commercial use, no attribution required; files in public/images/v2/),
 * and line-art icons as uniform white icons on brand tiles. Applies only when the redesign is on
 * (lib/design.ts); the live site and the CMS content are unchanged. Replace a photo by swapping its file.
 */

/** Original image path -> photo file in /images/v2/ (all 1600 x 1067). */
export const PHOTO_SWAP: Record<string, string> = {
  "/images/2024/08/1.-Cybersecurity-Expert-IT-Team-.webp": "/images/v2/1551434678-e076c223a692.jpg",
  "/images/2024/08/2.-Cyber-support-monitoring.webp": "/images/v2/1550439062-609e1531270e.jpg",
  "/images/2024/08/3.-Cyber-threat-identiification.webp": "/images/v2/1550751827-4bd374c3f58b.jpg",
  "/images/2024/08/4.-Cyber-solutions.webp": "/images/v2/1531482615713-2afd69097998.jpg",
  "/images/2024/04/Artboard-29.png": "/images/v2/1558494949-ef010cbdcc31.jpg",
  "/images/2024/04/managed-it-support.svg": "/images/v2/1573164713988-8665fc963095.jpg",
  "/images/2024/05/1000_F_358800829_vpKiwtie5e5CvruSLf2A1eyVgnSVmdIX-e1714349197814-removebg-preview.png": "/images/v2/1521737604893-d14cc237f11d.jpg",
  "/images/2024/04/city-location-3678885-3166661.webp": "/images/v2/1486406146926-c627a92ad1ab.jpg",
  "/images/2024/09/Why-IT-Support-important-for-business.webp": "/images/v2/1527689368864-3a821dbccc34.jpg",
  "/images/2024/05/7141014.webp": "/images/v2/1544197150-b99a580bb7a8.jpg",
  "/images/2024/04/1000_F_358800829_vpKiwtie5e5CvruSLf2A1eyVgnSVmdIX-e1714349197814.jpg": "/images/v2/1521737604893-d14cc237f11d.jpg",
  "/images/2024/08/cloud-monitoring-page-img.webp": "/images/v2/1460925895917-afdab827c52f.jpg",
  "/images/2024/04/Consulting-Overview-removebg-preview.png": "/images/v2/1542744173-8e7e53415bb0.jpg",
  "/images/2024/04/Outsource-IT-Help-Desk-Services.png": "/images/v2/1587560699334-cc4ff634909a.jpg",
  "/images/2024/09/Trusted-by-Industry-Leaders-Endorsed-by-Excellence\u200b-1-e1726049527745.webp": "/images/v2/1556761175-5973dc0f32e7.jpg",
  "/images/2024/09/Components-of-Data-Backup-and-Recovery-Solutions.webp": "/images/v2/1591808216268-ce0b82787efe.jpg",
  "/images/2024/09/Types-of-Enterprise-Backup-Solutions.webp": "/images/v2/1558494949-ef010cbdcc31.jpg",
  "/images/2024/09/Benefits-of-Backup-Solutions.webp": "/images/v2/1460925895917-afdab827c52f.jpg",
  "/images/2024/09/TTR-Technology-for-Data-Backup-Solution.webp": "/images/v2/1573164713988-8665fc963095.jpg",
  "/images/2024/09/Importance-of-Data-Backup.webp": "/images/v2/1544197150-b99a580bb7a8.jpg",
  "/images/2024/09/Top-10-Data-Backup-Best-Practices.webp": "/images/v2/1504868584819-f8e8b4b6d7e3.jpg",
  "/images/2024/09/Right-Backup-Strategy-for-Your-Business.webp": "/images/v2/1454165804606-c3d57bc86b40.jpg",
  "/images/2024/09/Secure-Your-Data-With-TTR-Technology.webp": "/images/v2/1614064641938-3bbee52942c7.jpg",
  "/images/2024/09/Outsourcing-Managed-IT.webp": "/images/v2/1522071820081-009f0129c71c.jpg",
  "/images/2024/09/Benefits-of-Managed-IT-Support.webp": "/images/v2/1552664730-d307ca884978.jpg",
  "/images/2024/09/Managed-IT-Solutions-for-Businesses.webp": "/images/v2/1517245386807-bb43f82c33c4.jpg",
  "/images/2024/09/Outsourced-IT-Service-Provider.webp": "/images/v2/1573164574572-cb89e39749b4.jpg",
  "/images/2024/09/TTR-Technology-Managed-IT-Support.webp": "/images/v2/1580894894513-541e068a3e2b.jpg",
  "/images/2024/09/Importance-of-Cybersecurity-Laws-to-Protect-Businesse.webp": "/images/v2/1454165804606-c3d57bc86b40.jpg",
  "/images/2024/09/Role-of-Cybercrime-Legislation-in-Preventing-Threats.webp": "/images/v2/1563206767-5b18f218e8de.jpg",
  "/images/2024/09/Managed-IT-Services-Can-Help-with-Cybersecurity-Laws-2.webp": "/images/v2/1542744173-8e7e53415bb0.jpg",
  "/images/2024/09/Managed-IT-Solutions-For-Your-Business.webp": "/images/v2/1521737604893-d14cc237f11d.jpg",
  "/images/2024/09/Fully-Managed-IT.webp": "/images/v2/1580894894513-541e068a3e2b.jpg",
  "/images/2024/09/Co-Managed-IT.webp": "/images/v2/1527689368864-3a821dbccc34.jpg",
  "/images/2024/09/Differences-between-Managed-vs.-Co-Managed-IT.webp": "/images/v2/1517245386807-bb43f82c33c4.jpg",
  "/images/2024/09/Advantages-and-Disadvantages-of-Fully-Managed-IT.webp": "/images/v2/1552664730-d307ca884978.jpg",
  "/images/2024/09/Disadvantages-and-Disadvantages-of-Fully-Managed-IT.webp": "/images/v2/1556761175-5973dc0f32e7.jpg",
  "/images/2024/09/Transforming-IT-Experience-with-TTR-Technolog.webp": "/images/v2/1573164713988-8665fc963095.jpg",
  "/images/2024/09/Cybersecurity-Budgets-Matter.webp": "/images/v2/1543286386-713bdd548da4.jpg",
  "/images/2024/09/Structure-of-a-Cybersecurity-Budget.webp": "/images/v2/1460925895917-afdab827c52f.jpg",
  "/images/2024/09/cyber-security-awareness-training.webp": "/images/v2/1542744173-8e7e53415bb0.jpg",
  "/images/2024/09/Compliance-and-Governance.webp": "/images/v2/1454165804606-c3d57bc86b40.jpg",
  "/images/2024/09/Security-Monitoring-and-Analytics.webp": "/images/v2/1504868584819-f8e8b4b6d7e3.jpg",
  "/images/2024/09/Manage-Cyber-Risks-with-GRC-Framework.webp": "/images/v2/1573164574572-cb89e39749b4.jpg",
  "/images/2024/09/Smart-Cybersecurity-Budgeting-Invest-Wisely-Protect-Effectively.webp": "/images/v2/1614064641938-3bbee52942c7.jpg",
  "/images/2024/09/Managed-IT-Services.webp": "/images/v2/1522071820081-009f0129c71c.jpg",
  "/images/2024/09/8-Reasons-why-Managed-IT-Services-Are-important-for-Local-Businesses.webp": "/images/v2/1497366216548-37526070297c.jpg",
  "/images/2024/05/Disaster-Recovery-Illustration-1.png": "/images/v2/1558494949-ef010cbdcc31.jpg",
  "/images/2024/07/Managed-IT-for-Biotechnology-Industry.webp": "/images/v2/1581091226825-a6a2a5aee158.jpg",
  "/images/2024/09/Step-by-Step-Breakdown-of-the-MSP-Onboarding-Checklist.webp": "/images/v2/1552664730-d307ca884978.jpg",
  "/images/2024/09/Mistakes-to-Avoid-During-MSP-Client-Onboarding.webp": "/images/v2/1454165804606-c3d57bc86b40.jpg",
  "/images/2024/09/Get-IT-Consultation-for-MSP-Onboarding.webp": "/images/v2/1517245386807-bb43f82c33c4.jpg",
  "/images/2024/10/Differences-Between-Physical-and-Virtual-Servers.webp": "/images/v2/1558494949-ef010cbdcc31.jpg",
  "/images/2024/10/Advantages-of-Virtual-Servers.webp": "/images/v2/1451187580459-43490279c0fa.jpg",
  "/images/2024/10/Drawbacks-of-Virtual-Servers.webp": "/images/v2/1543286386-713bdd548da4.jpg",
  "/images/2024/10/Drawbacks-of-Physical-Servers-2.webp": "/images/v2/1504868584819-f8e8b4b6d7e3.jpg",
  "/images/2024/10/Choose-a-Physical-Server.webp": "/images/v2/1591808216268-ce0b82787efe.jpg",
  "/images/2024/10/TTR-Technology-Physical-server-vs-Virtual-Servers.webp": "/images/v2/1573164713988-8665fc963095.jpg",
};

/** Topic photos (hero pictures for pages without their own). */
export const PHOTOS = {
  team: "/images/v2/1551434678-e076c223a692.jpg",
  soc: "/images/v2/1550439062-609e1531270e.jpg",
  circuit: "/images/v2/1550751827-4bd374c3f58b.jpg",
  teamlaptop: "/images/v2/1531482615713-2afd69097998.jpg",
  dc: "/images/v2/1558494949-ef010cbdcc31.jpg",
  dcwoman: "/images/v2/1573164713988-8665fc963095.jpg",
  office: "/images/v2/1521737604893-d14cc237f11d.jpg",
  city: "/images/v2/1486406146926-c627a92ad1ab.jpg",
  support: "/images/v2/1587560699334-cc4ff634909a.jpg",
  pair: "/images/v2/1527689368864-3a821dbccc34.jpg",
  patch: "/images/v2/1544197150-b99a580bb7a8.jpg",
  dash: "/images/v2/1460925895917-afdab827c52f.jpg",
  present: "/images/v2/1542744173-8e7e53415bb0.jpg",
  talk: "/images/v2/1556761175-5973dc0f32e7.jpg",
  cables: "/images/v2/1591808216268-ce0b82787efe.jpg",
  analytics: "/images/v2/1504868584819-f8e8b4b6d7e3.jpg",
  paper: "/images/v2/1454165804606-c3d57bc86b40.jpg",
  lock: "/images/v2/1614064641938-3bbee52942c7.jpg",
  cowork: "/images/v2/1522071820081-009f0129c71c.jpg",
  workshop: "/images/v2/1552664730-d307ca884978.jpg",
  meeting: "/images/v2/1517245386807-bb43f82c33c4.jpg",
  board: "/images/v2/1573164574572-cb89e39749b4.jpg",
  desk: "/images/v2/1580894894513-541e068a3e2b.jpg",
  code: "/images/v2/1563206767-5b18f218e8de.jpg",
  chart: "/images/v2/1543286386-713bdd548da4.jpg",
  space: "/images/v2/1497366216548-37526070297c.jpg",
  lab: "/images/v2/1581091226825-a6a2a5aee158.jpg",
  earth: "/images/v2/1451187580459-43490279c0fa.jpg",
} as const;

/** Line-art icons with a transparent background: drawn white on a brand tile. */
export const ICON_IMAGES = new Set<string>([
  "/images/2024/04/cloud-service.png",
  "/images/2024/04/consultant.png",
  "/images/2024/04/customer-service.png",
  "/images/2024/04/data-security.png",
  "/images/2024/04/services.png",
  "/images/2024/09/Business-email-security-ttr-technology-cyber-security.gif",
  "/images/2024/09/Compliance-and-law-for-cyber-security.gif",
  "/images/2024/09/Cybersecurity-awareness-training.gif",
  "/images/2024/09/Cybersecurity-regulations-1.gif",
  "/images/2024/09/Financial-impact-cybersecurity-1.gif",
  "/images/2024/09/cyber-security-awareness-1.gif",
  "/images/2024/09/data-breach-3.gif",
  "/images/2024/09/resnsomware.gif",
  "/images/2025/02/1-1.png",
]);

/** Line-art icons on a white background: drawn dark on a light tile. */
export const ICON_FLAT = new Set<string>([
  "/images/2024/04/customer-care-svgrepo-com-1.svg",
  "/images/2024/04/2435635-1.jpg",
  "/images/2024/04/2435635-2.jpg",
  "/images/2024/04/2435635-3.jpg",
  "/images/2024/04/2435635-4.jpg",
  "/images/2024/04/2435635-5.jpg",
  "/images/2024/04/2435635-7.jpg",
  "/images/2024/04/img15.jpg",
  "/images/2024/04/img16.jpg",
  "/images/2024/04/img17.jpg",
  "/images/2024/04/img18.jpg",
  "/images/2024/09/Copy-of-SASE-as-a-Service-1.png",
  "/images/2024/09/Copy-of-SASE-as-a-Service-2.png",
  "/images/2024/09/Copy-of-SASE-as-a-Service-3.png",
  "/images/2024/09/Copy-of-SASE-as-a-Service-4.png",
  "/images/2024/09/Copy-of-SASE-as-a-Service-5.png",
  "/images/2024/09/Copy-of-Web-Filtering-as-a-Service-1.png",
  "/images/2024/09/Copy-of-Web-Filtering-as-a-Service-2.png",
  "/images/2024/09/Copy-of-Web-Filtering-as-a-Service-3.png",
]);

/** Cartoons the site repeats in several sections: each place shows one of these related photos
 *  (picked by the element's id, so the same place always shows the same photo). */
export const PHOTO_ALTS: Record<string, string[]> = {
  "/images/2024/04/city-location-3678885-3166661.webp": [PHOTOS.city, PHOTOS.space, PHOTOS.office, PHOTOS.board],
  "/images/2024/04/Artboard-29.png": [PHOTOS.dc, PHOTOS.dcwoman, PHOTOS.cables, PHOTOS.soc, PHOTOS.patch],
  "/images/2024/04/managed-it-support.svg": [PHOTOS.dcwoman, PHOTOS.team, PHOTOS.support, PHOTOS.pair],
  "/images/2024/05/1000_F_358800829_vpKiwtie5e5CvruSLf2A1eyVgnSVmdIX-e1714349197814-removebg-preview.png": [PHOTOS.office, PHOTOS.pair, PHOTOS.desk, PHOTOS.cowork],
};

/** A photo for a card that has no picture of its own, by the words of its title (staging redesign:
 *  photo panels, photo tiles and the picture beside numbered steps). `used` keeps the photos of
 *  one group different from each other. */
const TOPICS: [RegExp, (keyof typeof PHOTOS)[]][] = [
  [/help ?desk|support|customer|24\s?[/x]\s?7/i, ["support", "pair", "desk"]],
  [/monitor|soc\b|detect|threat|siem|incident|response/i, ["soc", "dash", "code"]],
  [/network|firewall|infrastructure|server|data ?cent/i, ["dc", "cables", "patch", "dcwoman"]],
  [/cloud|backup|recover|continuity|disaster/i, ["cables", "earth", "dc"]],
  [/consult|strategy|plan|vision|mission|advis/i, ["board", "meeting", "present", "workshop"]],
  [/team|expert|professional|personal|people|staff|touch/i, ["team", "teamlaptop", "cowork", "office"]],
  [/location|on-?site|city|office|multiple|remote|global/i, ["city", "space", "office"]],
  [/complian|iso|certif|quality|legal|audit|assess|framework/i, ["paper", "lock", "analytics"]],
  [/cost|price|budget|predictable|financial|saving/i, ["chart", "analytics", "dash"]],
  [/secur|cyber|protect|endpoint|saas|vulnerab|data/i, ["lock", "circuit", "code", "soc"]],
  [/project|custom|solution|execution/i, ["workshop", "teamlaptop", "desk"]],
];
const ALL = Object.keys(PHOTOS) as (keyof typeof PHOTOS)[];
export function photoFor(title: string, index: number, used: Set<string>): string {
  const lists = [...TOPICS.filter(([re]) => re.test(title)).map(([, keys]) => keys), ALL.slice(index * 3), ALL];
  for (const keys of lists) {
    const hit = keys.find((k) => !used.has(PHOTOS[k]));
    if (hit) {
      used.add(PHOTOS[hit]);
      return PHOTOS[hit];
    }
  }
  return PHOTOS[ALL[index % ALL.length]];
}

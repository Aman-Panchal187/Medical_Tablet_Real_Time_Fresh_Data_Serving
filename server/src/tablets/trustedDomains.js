import { config } from '../config.js';

// Only sources from these domains (and their subdomains) are accepted.
// Override with TRUSTED_DOMAINS in .env (comma separated).
const DEFAULT_TRUSTED_DOMAINS = [
  // Official / regulatory / government
  'medlineplus.gov',
  'nlm.nih.gov', // includes dailymed.nlm.nih.gov
  'fda.gov', // includes accessdata.fda.gov, open.fda.gov
  'cdsco.gov.in',
  'nhs.uk',
  'medicines.org.uk', // UK electronic medicines compendium
  'mhra.gov.uk',
  'ema.europa.eu',
  'nih.gov', // NIH, includes ncbi.nlm.nih.gov, pubchem and ods.od.nih.gov
  'cdc.gov',
  'who.int',
  'canada.ca', // Health Canada drug product database
  'tga.gov.au',
  'hpra.ie',
  'nhsinform.scot',
  'ipc.gov.in', // Indian Pharmacopoeia Commission
  'nhp.gov.in', // National Health Portal, India
  'mohfw.gov.in',
  // Established clinical references
  'mayoclinic.org',
  'drugs.com',
  'rxlist.com',
  'go.drugbank.com',
  'webmd.com',
  'healthline.com',
  'medscape.com',
  'merckmanuals.com',
  'msdmanuals.com',
  'clevelandclinic.org',
  'hopkinsmedicine.org',
  'health.harvard.edu',
  'medicalnewstoday.com',
  'emedicinehealth.com',
  'verywellhealth.com',
  'patient.info',
  'goodrx.com',
  // Indian pharmacy / drug information (needed for Indian brands)
  '1mg.com',
  'netmeds.com',
  'pharmeasy.in',
  'apollopharmacy.in',
  'medplusmart.com',
  'practo.com',
  'medindia.net',
  'truemeds.in',
  'lybrate.com',
  'myupchar.com',
  'drugsupdate.com',
];

export const TRUSTED_DOMAINS = config.trustedDomainsOverride.length
  ? config.trustedDomainsOverride
  : DEFAULT_TRUSTED_DOMAINS;

export function isTrustedHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^www\./, '');
  return TRUSTED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

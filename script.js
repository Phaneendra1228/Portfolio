// ===== DATABASE INITIALIZATION =====
console.log("🚀 Portfolio Script Loaded: Version 37 (Global DB Active)");
window.PORTFOLIO_VERSION = 38;

// ===== SUPABASE CLIENT & HELPERS =====
let _supabaseClient = null;
function getSupabaseClient() {
  if (_supabaseClient) return _supabaseClient;
  const cfg = window.SUPABASE_CONFIG;
  if (!cfg || !window.supabase || !cfg.url || !cfg.anonKey) return null;
  if (cfg.url.startsWith('YOUR_SUPABASE_') || cfg.anonKey.startsWith('YOUR_SUPABASE_')) {
    return null;
  }
  _supabaseClient = window.supabase.createClient(cfg.url, cfg.anonKey, {auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:true}});
  return _supabaseClient;
}

async function dbGet(key) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const table = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.table) || 'portfolio_store';
  const { data, error } = await sb
    .from(table)
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) {
    console.warn(`Supabase dbGet(${key}) error:`, error.message);
    return null;
  }
  return data ? data.value : null;
}

async function dbSet(key, value) {
  const sb = getSupabaseClient();
  if (!sb) {
    console.warn(`Supabase not configured. Skipping dbSet(${key}).`);
    return false;
  }
  const table = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.table) || 'portfolio_store';
  const { data: savedRow, error } = await sb
    .from(table)
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
    .select('key').single();
  if (error) {
    console.error(`Supabase dbSet(${key}) error:`, error.message);
    return false;
  }
  return savedRow?.key === key;
}

async function syncCachedRecord(key,value){
  const pending=key+'_pending';
  localStorage.setItem(pending,'1');
  const ok=await dbSet(key,value).catch(()=>false);
  if(ok && JSON.stringify(value)===localStorage.getItem('custom_'+key.replace('_data','')))localStorage.removeItem(pending);
  return ok;
}

async function uploadFileToSupabase(folder, file) {
  const sb = getSupabaseClient();
  if (!sb) {
    throw new Error("Supabase is not configured. Add your URL and anonKey in supabase-config.js.");
  }
  const bucket = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.bucket) || 'portfolio-files';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${folder}/${crypto.randomUUID()}_${safeName}`;
  const { error: uploadError } = await sb.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: folder === 'certificate-previews' ? '31536000' : '3600',
      upsert: false,
      contentType: file.type || undefined
    });
  if (uploadError) {
    throw new Error(uploadError.message);
  }
  const { data: urlData } = sb.storage.from(bucket).getPublicUrl(filePath);
  return {
    url: urlData.publicUrl,
    path: filePath,
    name: file.name
  };
}

async function deleteFileFromSupabase(filePath) {
  if (!filePath) return;
  const sb = getSupabaseClient();
  if (!sb) return;
  const bucket = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.bucket) || 'portfolio-files';
  const { data, error } = await sb.storage.from(bucket).remove([filePath]);
  if (error) {
    console.warn("Supabase file delete warning:", error.message);
  }
  return !error && data?.length===1;
}

// Enable smooth scroll to top on reload, handled gracefully after preloader dismissal
if ('history' in window) {
  window.history.scrollRestoration = 'auto'; // Allow browser to restore scroll position first
}

// Globally accessible smooth scroll-to-top handler
window.smoothScrollToTop = () => {
  if (window.location.hash) {
    try {
      history.replaceState("", document.title, window.location.pathname + window.location.search);
    } catch(e) {
      console.warn("Could not clear hash:", e);
    }
  }
  
  // Perform smooth, hardware-accelerated scroll to top of Home section
  pageJump(0);
};

const defaultProfile = {
  name: "PHANEENDRA",
  fullName: "JUJJAVARAPU NAGA VENKATA PHANEENDRA",
  subtitle: "Full Stack Developer & AI/ML Engineer",
  roles: ["Full Stack Developer,\nAI & ML Engineer :)"],
  bio: "I started building software around the challenges students face when learning and preparing for interviews. With LearnFlow, I focused on organizing coursework. With Interview Mentor, I explored how to make interview practice more realistic. I also enjoy building prototypes with teammates at hackathons.",
  email: "Phanee2005@gmail.com",
  linkedin: "https://www.linkedin.com/in/jujjavarapu-naga-venkata-phaneendra-7416a232a/",
  github: "https://github.com/Phaneendra1228",
  instagram: "https://www.instagram.com/phaneendra_jnv/",
  image: "profile.jpg"
};

const defaultProjects = [
  {
    title: "LearnFlow",
    tag: "Web Development",
    description: "A JEE and NEET study coach with personalized revision plans for physics, chemistry, mathematics and biology.",
    link: "https://github.com/Phaneendra1228/LearnFlow",
    live: "https://learnflow-i17r.onrender.com/login"
  },
  {
    title: "Interview Mentor",
    tag: "App Development",
    description: "A desktop app for rehearsing coding and behavioral interviews with simulated questions and coaching.",
    link: "https://github.com/Phaneendra1228/Interview-Mentor",
    live: "https://interview-mentor-rosy.vercel.app"
  },
  {
    title: "DeepGuard AI",
    tag: "Web Development",
    description: "A deepfake detection tool for images and videos. It combines facial analysis and frequency forensics with interactive heatmaps and confidence scores.",
    link: "https://github.com/Phaneendra1228/AI-Based-Deepfake-Detection-System",
    live: "https://deepguard-ai-system1.vercel.app"
  }
];

const defaultCerts = [
  {title:"CodeSprint 2K26", org:"Audisankara", badge:"cyan", category:"Hackathon", date:"8 August 2026", pdf:"Codesprint_2k26 Nallore.pdf", description:"Participated in CodeSprint 2K26."},
  {title:"NYXORA 2K26", org:"Malla Reddy Engineering College & Management Sciences", badge:"cyan", category:"Hackathon", date:"26–27 March 2026", pdf:"NYXORA MREM 2K26.pdf", description:"Participated in the NYXORA 2K26 hackathon."},
  {
    title: "Tech Summit, Techknow 2.0",
    org: "Knowvation Learnings Pvt. Ltd.",
    badge: "green",
    date: "7th, 8th, 9th March 2025",
    pdf: "Knowation Learning Hackathon.pdf",
    description: "Participated in Techknow 2.0, a 24-Hour Hackathon & Tech Summit organized by Knowvation Learnings Pvt. Ltd.. Collaborated on innovative technology solutions, enhanced problem-solving abilities, and gained valuable experience in teamwork, creativity, and real-time project development in a competitive environment."
  },
  {
    title: "Fresher's CodeStorm 2K25",
    org: "Narsimha Reddy Engineering College",
    badge: "yellow",
    date: "25 April 2025",
    pdf: "Hackathon Certificate.pdf",
    description: "Secured Second Prize at CODESTORM 2K25, an 8-hour hackathon conducted by Narsimha Reddy Engineering College. Collaborated with team CTRL FREAKS (CS163) to solve real-time challenges through innovation, teamwork, and quick problem-solving under pressure."
  },
  {
    title: "Avinya Technical Event",
    org: "Anurag University",
    badge: "cyan",
    date: "18th - 19th September 2025",
    pdf: "Certificate_Avinya.pdf",
    description: "Successfully participated in AVINYA 2K25, a 24-Hour National Level Hackathon organized by the Department of Artificial Intelligence at Anurag University. Gained hands-on experience in AI-driven innovation, teamwork, and real-time problem-solving while collaborating on impactful technology solutions in a competitive environment."
  }
];

const defaultResumeUrl = "Phaneendra%20Resume.pdf";

const defaultEducation = [
  {
    institution: "Narsimha Reddy Engineering College",
    degree: "B.Tech",
    duration: "2024-2028",
    description: "Currently Studying At Narsimha Reddy Engineering College."
  },
  {
    institution: "Vignan Junior College, Hyderabad",
    degree: "Intermediate",
    duration: "2022-2024",
    description: "Completed class 12th at Vignan Junior College, Hyderabad."
  },
  {
    institution: "Bhashyam High School",
    degree: "High School",
    duration: "2022",
    description: "Completed class 10th at Bhashyam High School."
  }
];

if (!localStorage.getItem('portfolio_initialized')) {
  localStorage.setItem('custom_projects', JSON.stringify(defaultProjects));
  localStorage.setItem('custom_certificates', JSON.stringify(defaultCerts));
  localStorage.setItem('custom_education', JSON.stringify(defaultEducation));
  localStorage.setItem('custom_resume_url', defaultResumeUrl);
  localStorage.setItem('custom_profile', JSON.stringify(defaultProfile));
  localStorage.setItem('portfolio_initialized', 'true');
} else {
  // Ensure default profile exists in cache
  if (!localStorage.getItem('custom_profile')) {
    localStorage.setItem('custom_profile', JSON.stringify(defaultProfile));
  }
  // Ensure default resume link exists in cache
  if (!localStorage.getItem('custom_resume_url')) {
    localStorage.setItem('custom_resume_url', defaultResumeUrl);
  }
  // Ensure default education exists in cache
  if (!localStorage.getItem('custom_education')) {
    localStorage.setItem('custom_education', JSON.stringify(defaultEducation));
  }
  // Purge unwanted project and handle migrations
  try {
    let customProjects = JSON.parse(localStorage.getItem('custom_projects')) || [];
    // Ensure "Personalized Entrance Exam Coach" is removed permanently on old initializations
    customProjects = customProjects.filter(p => p.title !== "Personalized Entrance Exam Coach");
    localStorage.setItem('custom_projects', JSON.stringify(customProjects));

    // Migrate Avinya certificate date for existing users
    let customCerts = JSON.parse(localStorage.getItem('custom_certificates')) || [];
    let updatedCerts = false;
    customCerts = customCerts.map(c => {
      if (c.title === "Avinya Technical Event" && c.date === "2025") {
        c.date = "18th - 19th September 2025";
        updatedCerts = true;
      }
      return c;
    });
    if (updatedCerts) {
      localStorage.setItem('custom_certificates', JSON.stringify(customCerts));
    }
  } catch(e) {
    console.warn("Migration failed:", e);
  }
}

// ===== PREMIUM COLORS THEME DICTIONARY =====
const themes = {
  default: {
    '--bg-color': '#030712',
    '--card-bg': 'rgba(17, 24, 39, 0.7)',
    '--nav-bg': 'rgba(3, 7, 18, 0.8)',
    '--nav-menu-bg': 'rgba(3, 7, 18, 0.65)',
    '--border-color': 'rgba(255, 255, 255, 0.08)',
    '--text-main': '#ffffff',
    '--text-muted': '#ffffff',
    '--heading-color': '#ffffff',
    '--glass-rgb': '255, 255, 255',
    '--input-bg': 'rgba(0, 0, 0, 0.2)',
    '--accent-color': '#f9ca24',
    '--accent-gradient': 'linear-gradient(135deg, #f9ca24, #e67e22)',
    '--accent-hover': 'linear-gradient(135deg, #e67e22, #d4a017)',
    '--info-color': '#06b6d4'
  },
  emerald: {
    '--bg-color': '#022c22',
    '--card-bg': 'rgba(6, 78, 59, 0.4)',
    '--nav-bg': 'rgba(2, 44, 34, 0.8)',
    '--nav-menu-bg': 'rgba(2, 44, 34, 0.65)',
    '--border-color': 'rgba(16, 185, 129, 0.15)',
    '--text-main': '#ffffff',
    '--text-muted': '#a3a3a3',
    '--heading-color': '#ffffff',
    '--glass-rgb': '16, 185, 129',
    '--input-bg': 'rgba(2, 44, 34, 0.5)',
    '--accent-color': '#10b981',
    '--accent-gradient': 'linear-gradient(135deg, #10b981, #059669)',
    '--accent-hover': 'linear-gradient(135deg, #059669, #047857)',
    '--info-color': '#34d399'
  },
  cyberpunk: {
    '--bg-color': '#0f051d',
    '--card-bg': 'rgba(30, 9, 63, 0.4)',
    '--nav-bg': 'rgba(15, 5, 29, 0.8)',
    '--nav-menu-bg': 'rgba(15, 5, 29, 0.65)',
    '--border-color': 'rgba(236, 72, 153, 0.15)',
    '--text-main': '#ffffff',
    '--text-muted': '#a3a3a3',
    '--heading-color': '#ffffff',
    '--glass-rgb': '236, 72, 153',
    '--input-bg': 'rgba(15, 5, 29, 0.5)',
    '--accent-color': '#d946ef',
    '--accent-gradient': 'linear-gradient(135deg, #d946ef, #ec4899)',
    '--accent-hover': 'linear-gradient(135deg, #c084fc, #db2777)',
    '--info-color': '#a855f7'
  },
  sapphire: {
    '--bg-color': '#03071e',
    '--card-bg': 'rgba(26, 36, 86, 0.4)',
    '--nav-bg': 'rgba(3, 7, 30, 0.8)',
    '--nav-menu-bg': 'rgba(3, 7, 30, 0.65)',
    '--border-color': 'rgba(59, 130, 246, 0.15)',
    '--text-main': '#ffffff',
    '--text-muted': '#a3a3a3',
    '--heading-color': '#ffffff',
    '--glass-rgb': '59, 130, 246',
    '--input-bg': 'rgba(3, 7, 30, 0.5)',
    '--accent-color': '#3b82f6',
    '--accent-gradient': 'linear-gradient(135deg, #3b82f6, #6366f1)',
    '--accent-hover': 'linear-gradient(135deg, #2563eb, #4f46e5)',
    '--info-color': '#60a5fa'
  },
  crimson: {
    '--bg-color': '#110208',
    '--card-bg': 'rgba(67, 4, 29, 0.4)',
    '--nav-bg': 'rgba(17, 2, 8, 0.8)',
    '--nav-menu-bg': 'rgba(17, 2, 8, 0.65)',
    '--border-color': 'rgba(239, 68, 68, 0.15)',
    '--text-main': '#ffffff',
    '--text-muted': '#a3a3a3',
    '--heading-color': '#ffffff',
    '--glass-rgb': '239, 68, 68',
    '--input-bg': 'rgba(17, 2, 8, 0.5)',
    '--accent-color': '#ef4444',
    '--accent-gradient': 'linear-gradient(135deg, #ef4444, #dc2626)',
    '--accent-hover': 'linear-gradient(135deg, #dc2626, #b91c1c)',
    '--info-color': '#f87171'
  }
};

function applyTheme(themeName) {
  const root = document.documentElement;
  document.body.classList.toggle('custom-theme', !!themeName && themeName !== 'default');
  const theme = themes[themeName] || themes.default;
  const isLight = document.body.classList.contains('light-mode');
  
  Object.keys(theme).forEach(key => {
    if (isLight) {
      // In light mode, let standard CSS variables dictate general background/text,
      // but override accent highlights and gradients with theme values!
      if (key.includes('accent') || key.includes('info')) {
        root.style.setProperty(key, theme[key]);
      } else {
        root.style.removeProperty(key);
      }
    } else {
      // In dark mode, set all custom properties (bg, card-bg, text colors, etc.)
      root.style.setProperty(key, theme[key]);
    }
  });

  // Reapply mobile-specific overrides dynamically if viewport is mobile
  if (window.innerWidth <= 768) {
    if (isLight) {
      root.style.setProperty('--card-bg', 'rgba(255, 255, 255, 0.98)', 'important');
      root.style.setProperty('--nav-bg', 'rgba(255, 255, 255, 0.98)', 'important');
      root.style.setProperty('--nav-menu-bg', 'rgba(250, 246, 238, 0.65)', 'important');
    } else {
      root.style.setProperty('--card-bg', 'rgba(17, 24, 39, 0.96)', 'important');
      root.style.setProperty('--nav-bg', 'rgba(11, 15, 30, 0.97)', 'important');
      
      // Determine theme-specific semi-transparent color for mobile menu background
      let semiTrans = 'rgba(3, 7, 18, 0.65)';
      if (themeName === 'emerald') semiTrans = 'rgba(2, 44, 34, 0.65)';
      else if (themeName === 'cyberpunk') semiTrans = 'rgba(15, 5, 29, 0.65)';
      else if (themeName === 'sapphire') semiTrans = 'rgba(3, 7, 30, 0.65)';
      else if (themeName === 'crimson') semiTrans = 'rgba(17, 2, 8, 0.65)';
      
      root.style.setProperty('--nav-menu-bg', semiTrans, 'important');
    }
  }
}

// Helper to convert Base64 Data URL to binary Blob object for safe browser in-tab preview
function base64ToBlob(base64, type = "application/pdf") {
  try {
    const parts = base64.split(',');
    const binStr = atob(parts[1] || parts[0]);
    const len = binStr.length;
    const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      arr[i] = binStr.charCodeAt(i);
    }
    return new Blob([arr], { type });
  } catch (err) {
    console.error("Base64 conversion failed:", err);
    return null;
  }
}

// Asynchronously load resume from KVDB with local cache fallback
async function loadResume() {
  const link = document.getElementById('resume-download-link');
  if (!link) return;
  
  link.download = 'Phaneendra-Resume.pdf';
  // Set offline cache instantly
  const cachedData = localStorage.getItem('custom_resume_data');
  if (cachedData) {
    link.href = documentLink(cachedData);
    link.textContent = "Download Résumé";
  } else {
    link.href = defaultResumeUrl;
  }
  
  try {
    const payload = await dbGet('resume_data');
    if(cachedData!==localStorage.getItem('custom_resume_data'))return;
    if (payload !== null) {
      const resumeHref = payload.url || payload.data;
      if (resumeHref) {
        localStorage.setItem('custom_resume_data', resumeHref);
        localStorage.setItem('custom_resume_filename', payload.filename || 'resume.pdf');
        if (payload.path) {
          localStorage.setItem('custom_resume_path', payload.path);
        } else {
          localStorage.removeItem('custom_resume_path');
        }
        link.href = documentLink(resumeHref);
        link.textContent = "Download Résumé";
      } else {
        // Deleted globally or empty payload
        localStorage.removeItem('custom_resume_data');
        localStorage.removeItem('custom_resume_filename');
        localStorage.removeItem('custom_resume_path');
        link.href = defaultResumeUrl;
      }
    }
  } catch (err) {
    console.warn("Failed to load resume from Supabase:", err);
  }
}

// Mobile menu toggle
const menuBtn = document.querySelector('.menu-btn');
const menu = document.querySelector('.navbar .menu');
if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', menu.classList.toggle('active'));
    const icon = menuBtn.querySelector('i');
    if (icon) {
      icon.classList.toggle('active');
    }
    
    // Lock/unlock background scrolling on mobile when menu is active
    if (menu.classList.contains('active')) {
      document.body.classList.add('menu-active');
      document.documentElement.classList.add('menu-active');
    } else {
      document.body.classList.remove('menu-active');
      document.documentElement.classList.remove('menu-active');
    }
  });
}
// Close menu on link click
document.querySelectorAll('.navbar .menu a').forEach(a => {
  a.addEventListener('click', () => {
    menu.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
    const icon = menuBtn ? menuBtn.querySelector('i') : null;
    if (icon) {
      icon.classList.remove('active');
    }
    document.body.classList.remove('menu-active');
    document.documentElement.classList.remove('menu-active');
  });
});

// Theme Toggle Logic
const themeSwitch = document.getElementById('theme-switch');
const themeIcon = themeSwitch ? themeSwitch.querySelector('svg') : null;

if (themeSwitch && themeIcon) {
  const updateThemeLabel = () => {
    const target = document.body.classList.contains('light-mode') ? 'dark' : 'light';
    themeSwitch.setAttribute('aria-label', 'Switch to ' + target + ' mode');
  };
  updateThemeLabel();
  function changeTheme() {
    document.body.classList.toggle('light-mode');
    const profile = JSON.parse(localStorage.getItem('custom_profile')) || {};
    applyTheme(profile.theme || 'default');
    updateThemeLabel();
  }
  themeSwitch.addEventListener('click', () => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      changeTheme();
      return;
    }
    const rect = themeSwitch.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y));
    const root = document.documentElement;
    root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
    root.style.setProperty('--theme-radius', Math.ceil(radius) + 'px');
    document.startViewTransition(changeTheme);
  });
}

// Dynamic Profile Loader
function loadProfile() {
  const profile = JSON.parse(localStorage.getItem('custom_profile')) || defaultProfile;
  
  // Apply dynamic color theme
  const activeTheme = profile.theme || 'default';
  applyTheme(activeTheme);

  // Map active theme radio button in admin panel
  const radios = document.getElementsByName('website-theme');
  radios.forEach(radio => {
    if (radio.value === activeTheme) {
      radio.checked = true;
    }
  });
  
  const heading = document.querySelector('#home h1');
  const displayName = (profile.fullName || defaultProfile.fullName).trim();
  const lastSpace = displayName.lastIndexOf(' ') + 1;
  const highlight = document.createElement('span');
  highlight.textContent = displayName.slice(lastSpace);
  heading.replaceChildren(displayName.slice(0, lastSpace), highlight);
  document.querySelector('.role').textContent = profile.subtitle.replace(' & AI', ' | AI');
  document.querySelector('.footer-col h3').textContent = profile.fullName || defaultProfile.fullName;
  
  // 4. Hero Photo & About Photo
  const heroImg = document.querySelector('.portrait img');
  document.querySelector('.author img').src = profile.image || 'profile.jpg';
  document.querySelector('.author div').firstChild.textContent = profile.fullName || defaultProfile.fullName;
  if (heroImg) {
    heroImg.src = profile.image;
    heroImg.onerror = () => { heroImg.src = 'https://avatars.githubusercontent.com/u/202120526?v=4'; };
  }
  
  const aboutImg = document.querySelector('.about-content .left img');
  if (aboutImg) {
    aboutImg.src = profile.image;
    aboutImg.onerror = () => { aboutImg.src = 'https://avatars.githubusercontent.com/u/202120526?v=4'; };
  }
  
  // 5. About Details
  const aboutTextTitle = document.querySelector('.about-content .right .text');
  if (aboutTextTitle) {
    aboutTextTitle.innerHTML = `I'm ${plain(profile.name)} and I'm <span>${plain(profile.subtitle)}.</span>`;
  }
  
  const aboutBio = document.querySelector('.about-content .right p');
  if (aboutBio) {
    aboutBio.textContent = profile.bio;
  }
  
  // 6. Contact details
  const contactName = document.querySelector('.contact .icons .row:nth-child(1) .info .sub-title');
  if (contactName) contactName.textContent = profile.fullName;
  
  const contactEmail = document.querySelector('.contact .icons .row:nth-child(3) .info .sub-title a');
  if (contactEmail) {
    contactEmail.href = `mailto:${profile.email}`;
    contactEmail.textContent = profile.email;
  }
  
  // 7. Footer Bio
  const footerBio = document.querySelector('.footer-col p');
  if (footerBio) footerBio.textContent = `${profile.subtitle}`;
  
  // 8. Footer Copyright
  const footerCopyright = document.querySelector('.footer-bottom span');
  if (footerCopyright) {
    const year = new Date().getFullYear();
    footerCopyright.innerHTML = `&copy; ${year} ${plain(profile.name)}. All rights reserved.`;
  }
  
  // 9. Social links

  const socialIcons = document.querySelectorAll('.networks a, .social-links a, .check-me a');
  socialIcons.forEach(a => {
    const icon = a.querySelector('i');
    if (icon) {
      if (icon.classList.contains('fa-envelope')) {
        a.href = `mailto:${profile.email}`;
      } else if (icon.classList.contains('fa-linkedin-in') || icon.classList.contains('fa-linkedin')) {
        a.href = websiteLink(profile.linkedin);
      } else if (icon.classList.contains('fa-github')) {
        a.href = websiteLink(profile.github);
      } else if (icon.classList.contains('fa-instagram')) {
        a.href = websiteLink(profile.instagram);
      }
    }
  });
}

// Asynchronously load profile from KVDB with local cache fallback
async function syncProfile() {
  // First load from local storage cache for instant render
  loadProfile();
  
  try {
    const before=localStorage.getItem('custom_profile');
    const payload = await dbGet('profile_data');
    if(localStorage.getItem('profile_data_pending') || before!==localStorage.getItem('custom_profile'))return;
    if (payload && payload.name) {
      localStorage.setItem('custom_profile', JSON.stringify(payload));
      loadProfile(); // Update with latest database payload
    }
  } catch (err) {
    console.warn("Failed to load profile from Supabase, offline active:", err);
  }
}

function artworkForProject(title) {
  return {learnflow:'learning.svg?v=2','interview mentor':'interview.svg?v=2','deepguard ai':'deepguard.svg',eduverse:'eduverse.svg',industrialsymbio:'industrialsymbio.svg','code review agent':'review-agent.svg'}[title.trim().toLowerCase()];
}

function projectRecords(){
  const rows=JSON.parse(localStorage.getItem('custom_projects')||'[]');
  return window.expandProjects ? window.expandProjects(rows) : rows;
}
function safeAsset(url){
  return /^(https?:\/\/|data:image\/(png|jpeg|webp|gif);base64,|[\w. -]+(?:\/|$|\?))/i.test(url||'') ? url : '';
}
function websiteLink(value){
  try {
    const url=new URL(value);
    if (['https:','http:'].includes(url.protocol)) return url.href;
  } catch {}
  return '#';
}
function documentLink(value){
  if (/^data:application\/pdf;base64,/i.test(value)) return value;
  try {
    const url=new URL(value,'https://portfolio.invalid/');
    if (value && ['https:','http:'].includes(url.protocol)) return value;
  } catch {}
  return '#';
}
function plain(value){
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
// Load Projects from Database
function loadProjects() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;
  
  const projects = projectRecords();
  
  document.getElementById('nProjects').textContent = projects.length;
  if (!projects.length) {
    grid.innerHTML = '<p style="text-align:center;color:#ccc;width:100%">Projects coming soon...</p>';
    return;
  }
  

  grid.innerHTML = projects.slice(0, 3).map(p => {
    const art = plain(safeAsset(p.image));
    return `
      <div class="box">
        ${art ? `<img class="work-art" src="${art}" alt="">` : ''}
        <span class="project-kind">${plain(p.tag)}</span>
        <i class="fas fa-code"></i>
        <h3>${plain(p.title)}</h3>
        <p>${plain(p.description)}</p>
        <div class="work-links">

        </div>
      </div>
    `;
  }).join('');
}

// Contact form
const form = document.getElementById('contact-form');
if (form) {
  // Clear error styles on input
  form.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('invalid-field');
      const alertEl = document.getElementById('alert');
      if (alertEl && alertEl.classList.contains('alert-error')) {
        alertEl.style.visibility = 'hidden';
      }
    });
  });

  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    e.stopPropagation();

    // Clean up any previous invalid fields
    form.querySelectorAll('.invalid-field').forEach(el => el.classList.remove('invalid-field'));

    const nameInput = form.querySelector('input[name="name"]');
    const emailInput = form.querySelector('input[name="email"]');
    const subjectInput = form.querySelector('input[name="subject"]');
    const messageInput = form.querySelector('textarea[name="message"]');
    const alertEl = document.getElementById('alert');

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const subject = subjectInput ? subjectInput.value.trim() : '';
    const message = messageInput ? messageInput.value.trim() : '';

    let errorMessage = '';
    let errorField = null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name) {
      errorMessage = 'Please enter your name.';
      errorField = nameInput;
    } else if (!email) {
      errorMessage = 'Please enter your email address.';
      errorField = emailInput;
    } else if (!emailRegex.test(email)) {
      errorMessage = 'Please enter a valid email address.';
      errorField = emailInput;
    } else if (!subject) {
      errorMessage = 'Please enter a subject.';
      errorField = subjectInput;
    } else if (!message) {
      errorMessage = 'Please enter a message.';
      errorField = messageInput;
    }

    if (errorMessage) {
      if (errorField) {
        errorField.classList.add('invalid-field');
        errorField.focus();
      }
      if (alertEl) {
        alertEl.classList.add('alert-error');
        alertEl.style.visibility = 'visible';
        alertEl.innerHTML = `<span class="closebtn" onclick="this.parentElement.style.visibility='hidden'">&times;</span>❌ ${errorMessage}`;
        alertEl.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
      } else {
        alert(errorMessage);
      }
      return;
    }

    const to = document.querySelector('#contact .sub-title a[href^="mailto:"]').href.split('?')[0];
    const body = message + '\r\n\r\n' + name + '\r\n' + email;
    window.location.href = to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
}

loadProjects();

// Sticky Navbar & Scroll Up Button & Scroll Progress Scroll Effect (Optimized with requestAnimationFrame & DOM Cache)
const nav = document.querySelector('.navbar');
const scrollUpBtn = document.querySelector('.scroll-up-btn');
const scrollProgress = document.getElementById('scroll-progress');

// Keep wheel smoothing off nested scrollers and leave touch gestures native.
const reducedScroll = matchMedia('(prefers-reduced-motion: reduce)');
let smoothPage;
const nativeTouchScroll = matchMedia('(pointer: coarse), (max-width: 820px)');
function configureScroll(){
  smoothPage?.destroy();
  smoothPage = null;
  if (nativeTouchScroll.matches || reducedScroll.matches || !window.Lenis) return;
  smoothPage = new Lenis({
    autoRaf:true, lerp:0.135, syncTouch:false,
    prevent:node=>node.matches?.('dialog,.admin-modal,.ai-chat-window,.menu.active,textarea,select,[data-lenis-prevent]'),
    virtualScroll:()=>!document.querySelector('.admin-modal.active,dialog[open],.menu.active')
  });
}
configureScroll();
nativeTouchScroll.addEventListener('change',configureScroll);
reducedScroll.addEventListener('change',configureScroll);
function pageJump(top,instant=false){
  if(smoothPage){
    smoothPage.resize();
    smoothPage.scrollTo(top,{immediate:instant,duration:Math.min(1.05,.38+Math.abs(top-scrollY)/9500),
      easing:t=>1-Math.pow(1-t,3)});
  }else window.scrollTo({top,behavior:instant||reducedScroll.matches?'instant':'smooth'});
}
const nativeProgress = CSS.supports('animation-timeline: scroll(root)');
let scrollRange=1;
let pastNav=false, pastTop=false;
function paintScroll(){
  const y=window.scrollY;
  if (pastNav !== (y>50)) nav?.classList.toggle('scrolled',pastNav=y>50);
  if (pastTop !== (y>500)) scrollUpBtn?.classList.toggle('show',pastTop=y>500);
  if(scrollProgress && !nativeProgress)scrollProgress.style.transform='scaleX('+Math.min(1,Math.max(0,y/scrollRange))+')';
}
function measurePage(){
  if (!nativeProgress) scrollRange=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  paintScroll();
}
if (!nativeProgress) new ResizeObserver(measurePage).observe(document.body);
window.addEventListener('resize',measurePage);
window.addEventListener('scroll',paintScroll,{passive:true});

// Scroll Up Button Click
if (scrollUpBtn) {
  scrollUpBtn.addEventListener('click', () => {
    pageJump(0);
  });
}

// A helper function to initialize tilt on dynamically loaded projects
window.initTilt = function() {};

// Helper to crop white margins from the generated certificate thumbnail canvas
function cropCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  
  let top = 0, bottom = h - 1, left = 0, right = w - 1;
  
  // Find top bound (scanning for non-white pixels)
  outerLoop1: for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Pixel is not white (with safe threshold 240)
      if (r < 240 || g < 240 || b < 240) {
        top = y;
        break outerLoop1;
      }
    }
  }
  
  // Find bottom bound
  outerLoop2: for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (r < 240 || g < 240 || b < 240) {
        bottom = y;
        break outerLoop2;
      }
    }
  }
  
  // Find left bound
  outerLoop3: for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (r < 240 || g < 240 || b < 240) {
        left = x;
        break outerLoop3;
      }
    }
  }
  
  // Find right bound
  outerLoop4: for (let x = w - 1; x >= 0; x--) {
    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (r < 240 || g < 240 || b < 240) {
        right = x;
        break outerLoop4;
      }
    }
  }
  
  // Apply a small padding so it doesn't crop exactly to the pixel edge
  const padding = 10;
  left = Math.max(0, left - padding);
  top = Math.max(0, top - padding);
  right = Math.min(w - 1, right + padding);
  bottom = Math.min(h - 1, bottom + padding);
  
  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  
  if (cropWidth <= 0 || cropHeight <= 0) return canvas;
  
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = cropWidth;
  tempCanvas.height = cropHeight;
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
  return tempCanvas;
}

// Load Certificates from Database
const learningCertificates = [
  'AI Fluency for Students', 'AI Fluency: Framework & Foundations',
  'Building with the Claude API', 'Claude 101', 'Claude Code 101',
  'Claude Code in Action', 'Claude Platform 101', 'Introduction to Claude Cowork'
].map(title => ({
  title, org:'Anthropic', category:'Learning', badge:'completion', date:'', description:'',
  pdf:'certificates/anthropic/'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf'
}));

function portfolioCertificates() {
  const list = JSON.parse(localStorage.getItem('custom_certificates')) || [];
  // Include bundled 2026 documents when an older saved list contains only the original three.
  if (!localStorage.getItem('certificates_2026_edited') && list.length === 3 &&
      ['Hackathon Certificate.pdf','Knowation Learning Hackathon.pdf','Certificate_Avinya.pdf'].every(pdf => list.some(c => c.pdf === pdf))) {
    const additions = defaultCerts.filter(c => ['Codesprint_2k26 Nallore.pdf','NYXORA MREM 2K26.pdf'].includes(c.pdf));
    list.unshift(...additions);
  }
  // Upgrade older saved lists once, including those loaded from Supabase.
  if (list.length && !list.some(c => c.includesAnthropic)) {
    list.push(...learningCertificates.filter(course => !list.some(c => c.pdf === course.pdf || c.title === course.title)));
  }
  return list.map(c=>({...c,includesAnthropic:true,
    badge:!c.badgeExplicit && c.category==='Learning' && c.badge==='green' ? 'completion' : c.badge
  }));
}
function featuredCertificates(certs) {
  const slots = [1,2,3].map(position => certs.findIndex(c=>c.homePosition===position));
  const learning = certs.findIndex(c=>c.pdf?.endsWith('/building-with-the-claude-api.pdf'));
  const defaults = [certs.findIndex(c=>c.badge==='yellow'), learning<0 ? certs.findIndex(c=>c.category==='Learning') : learning, ...certs.keys()];
  slots.forEach((index,i)=>{
    if(index<0) slots[i]=defaults.find(n=>n>=0&&!slots.includes(n))??-1;
  });
  return slots.filter(index=>index>=0);
}

function loadCertificates() {
  const grid = document.getElementById('certificatesGrid');
  if (!grid) return;
  
  const certs = portfolioCertificates();
  document.getElementById('nCerts').textContent = certs.length;
  if (!certs.length) {
    grid.innerHTML = '<p style="text-align:center;color:#ccc;width:100%">Certificates coming soon...</p>';
    return;
  }
  
  const featured = new Set(featuredCertificates(certs));
  const previews = new Map([
    ['Knowation Learning Hackathon.pdf', 'Knowation Learning Hackathon.jpg'],
    ['Hackathon Certificate.pdf', 'Hackathon Certificate.jpg'],
    ['Certificate_Avinya.pdf', 'Certificate_Avinya.jpg'],
    ['Codesprint_2k26 Nallore.pdf', 'Codesprint_2k26 Nallore.jpg'],
    ['NYXORA MREM 2K26.pdf', 'NYXORA MREM 2K26.jpg']
  ]);
  grid.innerHTML = certs.map((c,index) => {
    const filename = (c.pdf || '').split(/[?#]/)[0].split('/').pop().replaceAll('%20', ' ');
    const bundledPreview = filename === '1798228434927_HWA26-AWHD-Jujjavarapu_Naga_Venkata_Phaneendra.pdf' ? 'hackwithaditya-2k26.jpg' : '';
    const preview = c.thumbnail || bundledPreview || (learningCertificates.some(course=>course.pdf===c.pdf) ? c.pdf.slice(0,-4)+'.jpg' : previews.get(c.pdf));
    const portraitPage = filename === 'Hackathon Certificate.pdf' || filename === 'Codesprint_2k26 Nallore.pdf';
    return `
      <a href="${plain(documentLink(c.pdf))}" target="_blank" rel="noopener noreferrer" class="cert-card">
        <div class="cert-body">
          <div class="award-art" aria-hidden="true">
            ${preview ? `<div class="paper"><img class="${portraitPage ? 'letterbox' : ''}" decoding="async" loading="${featured.has(index) ? 'eager' : 'lazy'}" src="${plain(preview)}" alt=""></div>` : '<div class="paper pending-paper" hidden><img alt=""></div>'}
            <svg viewBox="0 0 100 100" fill="none">
              <path d="M30 56 17 93l18-6 10 10 9-36M70 56l13 37-18-6-10 10-9-36" fill="currentColor"/>
              <circle cx="50" cy="41" r="36" fill="currentColor" stroke="white" stroke-width="3"/>
              <circle cx="50" cy="41" r="29" stroke="white" stroke-opacity=".6" stroke-width="2" stroke-dasharray="2 3"/>
              <path d="m50 20 6 13 15 2-11 11 3 15-13-7-13 7 3-15-11-11 15-2z" fill="white"/>
            </svg>
          </div>
          <div class="cert-title-row">
            <h3>${plain(c.title)}</h3>
            <span class="cert-badge cert-badge--${plain(c.badge)}">${c.badge === 'recognition' ? 'Certificate of Recognition' : c.badge === 'completion' ? 'Certificate of Completion' : c.badge === 'yellow' ? 'Certificate of Merit' : 'Certificate of Participation'}</span>
          </div>
          <p class="cert-org"><i class="fas fa-university"></i> ${plain(c.org)}</p>
          <p class="cert-date" ${c.date ? "" : "hidden"}><i class="far fa-calendar-alt"></i> ${plain(c.date)}</p>
          <p class="cert-desc" ${c.description ? "" : "hidden"}>${plain(c.description)}</p>
        </div>
      </a>
    `;
  }).join('');

  // Intercept clicks on cert cards with base64 PDF data and open as Blob URLs
  // Browsers block long data: URLs in href/window.open, so convert to Blob first
  document.querySelectorAll('.cert-card').forEach(card => {
    card.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (href && href.startsWith('data:application/pdf;base64,')) {
        e.preventDefault();
        const blob = base64ToBlob(href, "application/pdf");
        if (blob) {
          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl, '_blank');
          setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        } else {
          // Fallback: try opening directly (may still fail in some browsers)
          window.open(href, '_blank');
        }
      }
    });
  });

  observeCertificatePreviews(grid);
}

let pdfReady;
function loadPdfScripts(){
  const load = src => new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=resolve;
    script.onerror=()=>reject(new Error('PDF preview library could not load.'));
    document.head.append(script);
  });
  if(!pdfReady)pdfReady=(async()=>{
    if(!window.pdfjsLib)await load('vendor/pdfjs/pdf.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.js';
    if(location.protocol==='file:'&&!window.pdfjsWorker)await load('vendor/pdfjs/pdf.worker.js');
  })().catch(error=>{pdfReady=null;throw error});
  return pdfReady;
}
async function certificatePreview(source){
  await loadPdfScripts();
  const options=typeof source==='string' && !source.startsWith('data:') ?
    {url:source} : {data:await (typeof source==='string'?await fetch(source):source).arrayBuffer()};
  const task=pdfjsLib.getDocument({...options,isEvalSupported:false});
  try{
    const page=await (await task.promise).getPage(1);
    const size=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:860/Math.max(size.width,size.height)});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    if (source instanceof File) {
      // Store a compact, independently cacheable preview instead of embedding it in JSON.
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
      if (!blob) throw Error('Unable to create certificate preview.');
      return new File([blob], 'preview.jpg', {type:blob.type});
    }
    return canvas.toDataURL('image/jpeg',.82);
  }finally{await task.destroy()}
}
let previewObserver;
function observeCertificatePreviews(grid){
  grid.querySelectorAll('.paper img').forEach(img=>{
    img.addEventListener('load',()=>img.classList.toggle('letterbox',img.naturalHeight>img.naturalWidth),{once:true});
  });
  previewObserver?.disconnect();
  previewObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const card=entry.target;
      previewObserver.unobserve(card);
      const paper=card.querySelector('.pending-paper');
      const img=paper.querySelector('img');
      certificatePreview(card.href).then(src=>{
        img.onload=()=>{
          img.classList.toggle('letterbox',img.naturalHeight>img.naturalWidth);
          paper.hidden=false;
        };
        img.src=src;
      }).catch(()=>console.warn('Certificate preview unavailable. The PDF link remains available.'));
    }
  },{rootMargin:'200px'});
  grid.querySelectorAll('.pending-paper').forEach(el=>previewObserver.observe(el.closest('.cert-card')));
}

// Load Blogs from localStorage
function loadBlogs() {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;
  
  let blogs = JSON.parse(localStorage.getItem('custom_blogs'));
  
  if (!blogs || !blogs.length) {
    // Default initial blog post if nothing is stored
    blogs = [{
      title: "How Did Our Team Win 2nd Prize at CodeStorm 2K25? 🏆",
      date: "26 APRIL 2025",
      image: "blog1.jpg",
      text: "CodeStorm 2K25 was more than just a competition for me — it was an experience that taught me the true value of teamwork, confidence, and consistency. Throughout the event, our team stayed focused, supported each other, and gave our best in every round despite the pressure and competition around us. When we were announced as the 2nd Prize winners, it felt like every discussion, idea, and hard-working moment had finally paid off. More than the prize itself, this achievement gave me confidence in my abilities and motivated me to keep learning, improving, and aiming higher in the future.<br><br>— J N V Phaneendra"
    }];
    localStorage.setItem('custom_blogs', JSON.stringify(blogs));
  }
  
  grid.innerHTML = blogs.map(b => {
    return `
      <div class="blog-container">
        <button type="button" class="blog-image" aria-haspopup="dialog">
          <img src="${plain(b.image)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='profile.jpg'">
          <span>View full image &#8599;</span>
        </button>
        <div class="blog-content">
          <span class="blog-date">${plain(b.date)}</span>
          ${/codestorm/i.test(b.title) && /2nd prize/i.test(b.title) ? '<span class="prize">2nd prize &middot; CodeStorm 2K25</span>' : ''}
          <h3 class="blog-post-title">${plain(b.title)}</h3>
          <hr class="blog-divider">
          <p class="blog-text">${plain(b.text)}</p>
        </div>
      </div>
    `;
  }).join('');
}

// Sync Projects globally to Supabase
async function syncProjectsToGlobalDB(projects) {
  localStorage.setItem('projects_pending','1');
  projectSyncStatus('Saving…');
  const ok = await dbSet('projects_data', projects).catch(()=>false);
  if(ok && JSON.stringify(projects)===localStorage.getItem('custom_projects'))localStorage.removeItem('projects_pending');
  projectSyncStatus(ok?'Saved & synced':'Saved locally');
  return ok;
}

// Sync Certificates globally to Supabase
async function syncCertificatesToGlobalDB(certs, quiet=false) {
  localStorage.setItem('certificates_pending','1');
  const ok = await dbSet('certs_data', certs).catch(()=>false);
  if(ok && JSON.stringify(certs)===localStorage.getItem('custom_certificates'))localStorage.removeItem('certificates_pending');
  if (!ok && !quiet) {
    alert('Certificates saved locally. Save the homepage selection to retry sync.');
  }
  return ok;
}

// Sync Education globally to Supabase
async function syncEducationToGlobalDB(education) {
  const ok = await syncCachedRecord('education_data', education);
  if (!ok) {
    alert('⚠️ Education saved locally, but failed to sync to Supabase. Check supabase-config.js.');
  }
  return ok;
}

// Load Education details dynamically
function campusName(name){
  return /narsimha reddy/i.test(name) ? 'nrcm' : /vignan/i.test(name) ? 'vignan' : /bhashyam/i.test(name) ? 'bhashyam' : '';
}
function loadEducation() {
  const grid = document.getElementById('educationGrid');
  if (!grid) return;
  
  const education = JSON.parse(localStorage.getItem('custom_education')) || [];
  
  if (!education.length) {
    grid.innerHTML = '<p style="text-align:center;color:#ccc;width:100%">Education details coming soon...</p>';
    return;
  }
  
  grid.innerHTML = education.map(e => {
    const campus = campusName(e.institution);
    const photo = safeAsset(e.campusImage);
    return `
      <div class="box${photo?' has-photo':''}" data-campus="${campus}">
        ${photo ? '<img loading="lazy" decoding="async" class="edu-photo'+(e.campusFit==='contain'?' logo':'')+'" alt="" src="'+plain(photo)+'">' : ''}
        <i class="fas fa-graduation-cap"></i>
        <span>${plain(e.duration)}</span>
        <h3>${plain(e.degree)}</h3>
        <p><strong>${plain(e.institution)}</strong>${e.description && !e.description.toLowerCase().includes(e.institution.toLowerCase()) ? ' &middot; ' + plain(e.description) : ''}</p>
      </div>
    `;
  }).join('');
}

// Asynchronously load projects from Supabase with local cache fallback
async function syncProjects() {
  loadProjects(); // Render immediately from local cache
  
  try {
    const payload = await dbGet('projects_data');
    if (!localStorage.getItem('projects_pending') && payload && Array.isArray(payload)) {
      const serialized = JSON.stringify(payload);
      if (serialized === localStorage.getItem('custom_projects')) return;
      localStorage.setItem('custom_projects', serialized);
      loadProjects(); // Render with latest database payload
    }
  } catch (err) {
    console.warn("Failed to load projects from Supabase:", err);
  }
}

// Asynchronously load certificates from Supabase with local cache fallback
async function syncCertificates() {
  loadCertificates(); // Render immediately from local cache
  
  try {
    const before = localStorage.getItem('custom_certificates');
    const payload = await dbGet('certs_data');
    if (!localStorage.getItem('certificates_pending') && before===localStorage.getItem('custom_certificates') && Array.isArray(payload)) {
      const serialized = JSON.stringify(payload);
      if (before === serialized) return;
      localStorage.setItem('custom_certificates', serialized);
      loadCertificates(); // Render with latest database payload
    }
  } catch (err) {
    console.warn("Failed to load certificates from Supabase:", err);
  }
}

// Asynchronously load education from Supabase with local cache fallback
async function syncEducation() {
  loadEducation(); // Render immediately from local cache
  
  try {
    const before=localStorage.getItem('custom_education');
    const payload = await dbGet('education_data');
    if(localStorage.getItem('education_data_pending') || before!==localStorage.getItem('custom_education'))return;
    if (payload && Array.isArray(payload)) {
      localStorage.setItem('custom_education', JSON.stringify(payload));
      loadEducation(); // Render with latest database payload
    }
  } catch (err) {
    console.warn("Failed to load education from Supabase:", err);
  }
}

// Sync Blogs globally to Supabase
async function syncBlogsToGlobalDB(blogs) {
  const ok = await syncCachedRecord('blogs_data', blogs);
  if (!ok) {
    alert('⚠️ Blogs saved locally, but failed to sync to Supabase. Check supabase-config.js.');
  }
  return ok;
}

// Asynchronously load blogs from Supabase with local cache fallback
async function syncBlogs() {
  loadBlogs(); // Render immediately from local cache
  
  try {
    const before=localStorage.getItem('custom_blogs');
    const payload = await dbGet('blogs_data');
    if(localStorage.getItem('blogs_data_pending') || before!==localStorage.getItem('custom_blogs'))return;
    if (payload && Array.isArray(payload)) {
      localStorage.setItem('custom_blogs', JSON.stringify(payload));
      loadBlogs(); // Render with latest database payload
    }
  } catch (err) {
    console.warn("Failed to load blogs from Supabase:", err);
  }
}

// Initial Dynamic Load Trigger
document.addEventListener('DOMContentLoaded', () => {
  syncProjects();
  syncCertificates();
  syncEducation();
  syncBlogs();
  loadResume();
  syncProfile();
});

// ===== ADMIN PANEL LOGIC =====
(function() {
  const adminFloatBtn = document.getElementById('admin-float-btn');
  const menuAdminBtn = document.getElementById('menu-admin-btn');
  const loginModal = document.getElementById('admin-login-modal');
  const dashboardModal = document.getElementById('admin-dashboard-modal');
  const projFormModal = document.getElementById('project-form-modal');
  const certFormModal = document.getElementById('cert-form-modal');
  const blogFormModal = document.getElementById('blog-form-modal');
  const eduFormModal = document.getElementById('education-form-modal');
  const exportModal = document.getElementById('export-config-modal');
  
  const closeLogin = document.getElementById('close-login-modal');
  const closeDashboard = document.getElementById('close-dashboard-modal');
  const closeProjForm = document.getElementById('close-project-form');
  const closeCertForm = document.getElementById('close-cert-form');
  const closeBlogForm = document.getElementById('close-blog-form');
  const closeEduForm = document.getElementById('close-education-form');
  const closeExport = document.getElementById('close-export-modal');
  
  const loginSubmit = document.getElementById('login-submit-btn');
  const adminEmailInput = document.getElementById('admin-email');
  const adminPasswordInput = document.getElementById('admin-password');
  const loginError = document.getElementById('login-error');
  const logoutBtn = document.getElementById('btn-admin-logout');
  
  // Dashboard lists
  const adminProjectsList = document.getElementById('admin-projects-list');
  const adminEducationList = document.getElementById('admin-education-list');
  const adminCertsList = document.getElementById('admin-certs-list');
  const adminBlogList = document.getElementById('admin-blog-list');
  const adminMessagesList = document.getElementById('admin-messages-list');
  
  // Form submission and trigger buttons
  const btnAddProject = document.getElementById('btn-add-project');
  const btnAddCert = document.getElementById('btn-add-cert');
  const btnAddBlog = document.getElementById('btn-add-blog');
  const btnAddEducation = document.getElementById('btn-add-education');
  const btnClearMessages = document.getElementById('btn-clear-messages');
  const btnReloadMessages = document.getElementById('btn-reload-messages');
  const btnExportConfig = document.getElementById('btn-export-config');
  const projectForm = document.getElementById('project-form');
  const certForm = document.getElementById('cert-form');
  const educationForm = document.getElementById('education-form');
  const certFileInput = document.getElementById('form-cert-file');
  const certUploadText = document.getElementById('cert-upload-text');
  const certUploadInfo = document.getElementById('cert-upload-info');
  const certUploadZone = document.getElementById('cert-upload-zone');
  
  const blogForm = document.getElementById('blog-form');
  const blogFileInput = document.getElementById('form-blog-file');
  const blogUploadText = document.getElementById('blog-upload-text');
  const blogUploadInfo = document.getElementById('blog-upload-info');
  const blogUploadZone = document.getElementById('blog-upload-zone');
  const resumeForm = document.getElementById('admin-resume-form');
  const resumeFileInput = document.getElementById('admin-resume-file');
  const uploadZoneText = document.getElementById('upload-zone-text');
  const uploadFileInfo = document.getElementById('upload-file-info');
  const resumeUploadZone = document.getElementById('resume-upload-zone');
  const btnDeleteResume = document.getElementById('btn-delete-resume');
  
  // Export Elements
  const exportDataJson = document.getElementById('export-data-json');
  const btnCopyExport = document.getElementById('btn-copy-export');

  // Open modals flow
  const openAdminFlow = () => {
    loginModal.classList.add('active');
    adminPasswordInput.value='';
    adminEmailInput.focus();
    loginError.style.display='none';
    // Automatically reset mobile hamburger close icon back to active bars state
    const menuBtnIcon = document.querySelector('.menu-btn i');
    if (menuBtnIcon) menuBtnIcon.classList.remove('active');
    
    // Also close the mobile menu container and release scroll lock
    const mobileMenu = document.querySelector('.navbar .menu');
    if (mobileMenu) mobileMenu.classList.remove('active');
    document.body.classList.remove('menu-active');
    document.documentElement.classList.remove('menu-active');
  };

  if (adminFloatBtn) {
    adminFloatBtn.addEventListener('click', openAdminFlow);
  }
  if (menuAdminBtn) {
    menuAdminBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openAdminFlow();
    });
  }
  
  // Global keyboard shortcut for Admin Panel (Ctrl + Alt + A)
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.altKey && (e.key.toLowerCase() === 'a' || e.code === 'KeyA')) {
      e.preventDefault();
      openAdminFlow();
    }
  });

  // Close buttons
  const modalsList = [
    { btn: closeLogin, modal: loginModal },
    { btn: closeDashboard, modal: dashboardModal },
    { btn: closeProjForm, modal: projFormModal },
    { btn: closeCertForm, modal: certFormModal },
    { btn: closeBlogForm, modal: blogFormModal },
    { btn: closeEduForm, modal: eduFormModal },
    { btn: closeExport, modal: exportModal }
  ];
  
  modalsList.forEach(m => {
    if (m.btn) {
      m.btn.addEventListener('click', () => {
        m.modal.classList.remove('active');
        if (m.modal === dashboardModal) {
          endAdminSession();
        }
      });
    }
  });

  // Close modals when clicking outside the content area
  document.querySelectorAll('.admin-modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        if (modal === dashboardModal) {
          endAdminSession();
        }
      }
    });
  });

  // Credentials are held in memory only. Clear protected panels on session loss.
  let ownerActive=false;
  let inbox=null;
  let inboxRequest=0;
  let inboxBusy=false;
  let attempt=0;
  function clearAdmin(){
    ownerActive=false;
    inbox=null;
    inboxRequest++;
    document.getElementById('stat-unique-visitors').textContent='—';
    adminEmailInput.value='';
    adminPasswordInput.value='';
    document.querySelectorAll('.admin-modal.active:not(#admin-login-modal)').forEach(el=>el.classList.remove('active'));
    adminMessagesList?.replaceChildren();
    document.getElementById('stat-countries-list')?.replaceChildren();
  }
  function endAdminSession(){
    attempt++;
    clearAdmin();
    getSupabaseClient()?.auth.signOut({scope:'local'}).catch(()=>{});
  }
  getSupabaseClient()?.auth.onAuthStateChange(event=>{
    if(event==='SIGNED_OUT')clearAdmin();
  });
  window.addEventListener('pagehide',()=>{if(ownerActive)endAdminSession()});
  // Handle Login
  if (loginSubmit) {
    loginSubmit.addEventListener('click', performLogin);
  }
  if (adminEmailInput) {
    adminEmailInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') performLogin();
    });
  }
  if (adminPasswordInput) {
    adminPasswordInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') performLogin();
    });
  }
  
  async function performLogin(){
    if(loginSubmit.disabled)return;
    const sb=getSupabaseClient();
    const id=++attempt;
    loginSubmit.disabled=true;
    loginError.style.display='none';
    try{
      if(!sb)throw Error('Authentication service unavailable.');
      const {data,error}=await sb.auth.signInWithPassword({
        email:adminEmailInput.value.trim(),password:adminPasswordInput.value
      });
      if(error||!data.user)throw Error('Sign-in failed.');
      const check=await sb.rpc('portfolio_verify_owner');
      if(check.error||check.data!==true||id!==attempt||!loginModal.classList.contains('active'))throw Error('Owner verification failed.');
      ownerActive=true;
      loginModal.classList.remove('active');
      openDashboard();
      document.getElementById('btn-reload-analytics')?.click();
    }catch{
      endAdminSession();
      loginError.textContent='Could not verify the portfolio owner. Check your Supabase sign-in and connection.';
      loginError.style.display='block';
    }finally{
      adminPasswordInput.value='';
      loginSubmit.disabled=false;
    }
  }
  
  dashboardModal.querySelector('.admin-tabs').addEventListener('click', event => {
    const button=event.target.closest('.tab-btn');
    if(!button)return;
    dashboardModal.querySelectorAll('.tab-btn').forEach(el=>el.classList.toggle('active',el===button));
    dashboardModal.querySelectorAll('.tab-content').forEach(el=>el.classList.toggle('active',el.id===button.dataset.tab));
  });

  // Open Dashboard Controls
  function openDashboard() {
    if(!ownerActive)return;
    renderDashboardLists();
    populateProfileForm();
    
    // Display current resume file info in upload zone
    const currentName = localStorage.getItem('custom_resume_filename');
    if (uploadZoneText) {
      if (currentName) {
        uploadZoneText.textContent = `Current: ${currentName}`;
        if (uploadFileInfo) uploadFileInfo.textContent = "Upload a new PDF to replace it";
        if (resumeUploadZone) {
          resumeUploadZone.style.borderColor = "#06b6d4";
          resumeUploadZone.style.background = "rgba(6, 182, 212, 0.02)";
        }
      } else {
        uploadZoneText.textContent = "Drag & Drop or Click to Upload PDF";
        if (uploadFileInfo) uploadFileInfo.textContent = "Maximum size: 2MB";
        if (resumeUploadZone) {
          resumeUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
          resumeUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
        }
      }
    }
    
    dashboardModal.classList.add('active');
  }
  
  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  // Private messages stay in this verified session only.
  async function renderMessagesList() {
    if (!adminMessagesList || !ownerActive || inboxBusy) return;
    const request=++inboxRequest;
    inbox=null;
    
    // Show spinner loader
    adminMessagesList.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 20px; gap: 15px; color: var(--text-muted); text-align: center;">
        <i class="fas fa-spinner fa-spin" style="font-size: 26px; color: #f9ca24;"></i>
        <span style="font-size: 13px; font-family: 'Outfit', sans-serif; letter-spacing: 2px; font-weight: 600; text-transform: uppercase;">Syncing with global database...</span>
      </div>
    `;
    
    try {
      const {data,error}=await getSupabaseClient().from(window.SUPABASE_CONFIG.table || 'portfolio_store')
        .select('value,updated_at').eq('key','messages').maybeSingle();
      if(!ownerActive || request!==inboxRequest)return;
      if(error || (data && !Array.isArray(data.value)))throw Error('Inbox unavailable');
      inbox=data;
      const messages=data?.value || [];

        
        if (!messages.length) {
          adminMessagesList.innerHTML = '<p style="color: var(--text-muted); font-size: 13px; text-align: center; padding: 20px 0;">No messages received yet.</p>';
        } else {
          adminMessagesList.innerHTML = messages.map((m, idx) => `
            <div class="admin-item" style="flex-direction: column; align-items: flex-start; gap: 8px; padding: 15px; margin-bottom: 5px;">
              <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
                <h5 style="color: var(--accent-color); font-size: 14px; font-weight: 600; margin: 0;">${escapeHtml(m.name)}</h5>
                <button class="btn-del" onclick="deleteMessage(${idx})" style="background: transparent; border: none; cursor: pointer; padding: 5px; font-size: 14px; color: #ef4444;">Delete</button>
              </div>
              <div style="font-size: 12px; color: var(--info-color); font-weight: 500;">Email: <a href="mailto:${escapeHtml(m.email)}" style="color: var(--info-color); text-decoration: underline;">${escapeHtml(m.email)}</a></div>
              <div style="font-size: 12px; color: var(--text-muted); font-weight: 500;">Subject: ${escapeHtml(m.subject)}</div>
              <p style="font-size: 13px; color: var(--text-main); line-height: 1.5; margin: 5px 0 0; white-space: pre-wrap; width: 100%; border-top: 1px solid var(--border-color); padding-top: 8px;">${escapeHtml(m.message)}</p>
              <div style="font-size: 11px; color: var(--text-muted); width: 100%; text-align: right; margin-top: 5px;">${escapeHtml(m.date)}</div>
            </div>
          `).reverse().join('');
        }
    } catch {
      if(ownerActive && request===inboxRequest){
        inbox=null;
        adminMessagesList.textContent='Unable to load messages. Please reload the inbox.';
      }
    }
  }

  // Render Project/Cert/Message lists inside dashboard
  const picker = document.getElementById('certificate-picks');
  const slots = picker.querySelector('.cert-slots');
  const notice = picker.querySelector('output');
  const savePicks = picker.querySelector('[type=submit]');
  let selection = [];
  let snapshot;
  function showPicks(certs) {
    snapshot = localStorage.getItem('custom_certificates');
    selection = featuredCertificates(certs);
    slots.replaceChildren();
    selection.forEach((index,i)=>{
      const label = document.createElement('label');
      label.append('Position '+(i+1));
      const select = document.createElement('select');
      certs.forEach((cert,n)=>select.add(new Option(cert.title+' · '+cert.org,n)));
      select.value = index;
      select.onchange = ()=>{
        const next = Number(select.value);
        const other = selection.indexOf(next);
        if(other>=0){
          selection[other]=selection[i];
          slots.querySelectorAll('select')[other].value=selection[i];
        }
        selection[i]=next;
        notice.textContent='Unsaved changes';
      };
      label.append(select);
      slots.append(label);
    });
    savePicks.disabled=!selection.length;
    notice.textContent=localStorage.getItem('certificates_pending')?'Saved locally · save again to sync':'';
  }
  document.getElementById('tab-btn-certs').addEventListener('click',()=>{if(snapshot!==localStorage.getItem('custom_certificates'))showPicks(portfolioCertificates())});
  picker.querySelector('.undo').onclick=()=>showPicks(portfolioCertificates());
  picker.onsubmit=async event=>{
    event.preventDefault();
    const certs=portfolioCertificates();
    if(snapshot!==localStorage.getItem('custom_certificates')){
      renderDashboardLists();
      notice.textContent='Certificates changed. Review the updated list and choose again.';
      return;
    }
    certs.forEach((cert,index)=>cert.homePosition=selection.indexOf(index)+1);
    try{
      localStorage.setItem('custom_certificates',JSON.stringify(certs));
      loadCertificates();
      showPicks(certs);
      savePicks.disabled=true;
      notice.textContent='Saving…';
      const ok=await syncCertificatesToGlobalDB(certs,true);
      if(notice.textContent==='Saving…') notice.textContent=ok?'Saved & synced':'Saved locally · save again to sync';
    }catch{
      notice.textContent='Unable to save. Check available browser storage.';
    }finally{savePicks.disabled=false}
  };
  function renderDashboardLists() {
    const projects = projectRecords();
    const certs = portfolioCertificates();
    
    // Render Projects list
    if (adminProjectsList) {
      if (!projects.length) {
        adminProjectsList.innerHTML = '<p style="color: var(--text-muted); font-size: 13px;">No projects found.</p>';
      } else {
        adminProjectsList.innerHTML = projects.map((p, idx) => `
          <div class="admin-item">
            ${safeAsset(p.image) ? `<img class="admin-thumb" src="${plain(p.image)}" alt="">` : ""}
            <div class="admin-item-info">
              <h5>${plain(p.title)}</h5>
              <span>${idx<3?"Featured · ":""}${plain(p.tag)}</span>
            </div>
            <div class="admin-item-actions">
              <button class="btn-edit" onclick="editProject(${idx})">Edit</button>
              <button class="btn-del" onclick="deleteProject(${idx})">Delete</button>
            </div>
          </div>
        `).join('');
      }
    }
    
    showPicks(certs);
    // Render Certificates list
    if (adminCertsList) {
      if (!certs.length) {
        adminCertsList.innerHTML = '<p style="color: var(--text-muted); font-size: 13px;">No certificates found.</p>';
      } else {
        adminCertsList.innerHTML = certs.map((c, idx) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <h5>${plain(c.title)}</h5>
              <span>${plain(c.org)}</span>
            </div>
            <div class="admin-item-actions">
              <button class="btn-edit" onclick="editCertificate(${idx})">Edit</button>
              <button class="btn-del" onclick="deleteCertificate(${idx})">Delete</button>
            </div>
          </div>
        `).join('');
      }
    }

    // Render Education list
    if (adminEducationList) {
      const education = JSON.parse(localStorage.getItem('custom_education')) || [];
      if (!education.length) {
        adminEducationList.innerHTML = '<p style="color: var(--text-muted); font-size: 13px;">No education details found.</p>';
      } else {
        adminEducationList.innerHTML = education.map((e, idx) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <h5>${plain(e.degree)}</h5>
              <span>${plain(e.institution)} (${plain(e.duration)})</span>
            </div>
            <div class="admin-item-actions">
              <button class="btn-edit" onclick="editEducation(${idx})">Edit</button>
              <button class="btn-del" onclick="deleteEducation(${idx})">Delete</button>
            </div>
          </div>
        `).join('');
      }
    }

    // Render Blog list
    if (adminBlogList) {
      const blogs = JSON.parse(localStorage.getItem('custom_blogs')) || [];
      if (!blogs.length) {
        adminBlogList.innerHTML = '<p style="color: var(--text-muted); font-size: 13px;">No blogs found.</p>';
      } else {
        adminBlogList.innerHTML = blogs.map((b, idx) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <h5>${plain(b.title)}</h5>
              <span>${plain(b.date)}</span>
            </div>
            <div class="admin-item-actions">
              <button class="btn-edit" onclick="editBlog(${idx})">Edit</button>
              <button class="btn-del" onclick="deleteBlog(${idx})">Delete</button>
            </div>
          </div>
        `).join('');
      }
    }

    // Trigger async global message fetch and rendering
    renderMessagesList();
  }
  
  // Expose CRUD actions globally so onclick handles work
  window.deleteProject = async function(idx) {
    if (confirm('Are you sure you want to delete this project?')) {
      const projects = projectRecords();
      projects.splice(idx, 1);
      localStorage.setItem('custom_projects', JSON.stringify(projects));
      renderDashboardLists();
      loadProjects();
      await syncProjectsToGlobalDB(projects);
    }
  };
  
  window.deleteCertificate = async function(idx) {
    if (confirm('Are you sure you want to delete this certificate?')) {
      const certs = portfolioCertificates();
      certs.splice(idx, 1);
      localStorage.setItem('certificates_2026_edited','1');
      localStorage.setItem('custom_certificates', JSON.stringify(certs));
      renderDashboardLists();
      loadCertificates();
      await syncCertificatesToGlobalDB(certs);
    }
  };

  window.deleteEducation = async function(idx) {
    if (confirm('Are you sure you want to delete this education entry?')) {
      const education = JSON.parse(localStorage.getItem('custom_education')) || [];
      education.splice(idx, 1);
      localStorage.setItem('custom_education', JSON.stringify(education));
      renderDashboardLists();
      loadEducation();
      await syncEducationToGlobalDB(education);
    }
  };

  window.deleteBlog = async function(idx) {
    if (confirm('Are you sure you want to delete this blog post?')) {
      const blogs = JSON.parse(localStorage.getItem('custom_blogs')) || [];
      blogs.splice(idx, 1);
      localStorage.setItem('custom_blogs', JSON.stringify(blogs));
      renderDashboardLists();
      loadBlogs();
      await syncBlogsToGlobalDB(blogs);
    }
  };

  async function removeMessages(index){
    if (!ownerActive || inboxBusy || !inbox?.value.length) return;
    const clear=index===null;
    if (!clear && (!Number.isInteger(index) || !inbox.value[index])) return;
    if (!confirm(clear ? 'Delete ALL received messages? This cannot be undone.' : 'Delete this message?')) return;
    const current=inbox;
    const next=clear ? [] : current.value.filter((_,i)=>i!==index);
    inboxBusy=true;
    try {
      // Reject stale selections if another session changed the inbox.
      const {data,error}=await getSupabaseClient().from(window.SUPABASE_CONFIG.table || 'portfolio_store')
        .update({value:next,updated_at:new Date().toISOString()})
        .eq('key','messages').eq('updated_at',current.updated_at).select('key').single();
      if(error || data?.key!=='messages')throw Error();
    } catch {
      if(ownerActive && inbox===current)alert('Deletion could not be confirmed. Check the refreshed inbox before retrying.');
    } finally {
      inboxBusy=false;
      await renderMessagesList();
    }
  }
  window.deleteMessage=index=>removeMessages(index);
  btnClearMessages?.addEventListener('click',()=>removeMessages(null));

  if (btnReloadMessages) {
    btnReloadMessages.addEventListener('click', async () => {
      const originalHtml = btnReloadMessages.innerHTML;
      btnReloadMessages.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Reloading...';
      btnReloadMessages.disabled = true;
      
      try {
        await renderMessagesList();
      } catch (err) {
        console.warn("Reload messages failed:", err);
      } finally {
        btnReloadMessages.innerHTML = originalHtml;
        btnReloadMessages.disabled = false;
      }
    });
  }
  
  // Save Project Form
  if (projectForm) {
    projectForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = projectForm.querySelector('[type=submit]');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
      btn.disabled = true;

      const idx = document.getElementById('project-edit-index').value;
      const projects = projectRecords();
      
      const newProj = {
        ...studyFields(),
        ...(idx!==""?{slug:projects[Number(idx)].slug}:{}),
        title: document.getElementById('form-proj-title').value,
        tag: document.getElementById('form-proj-category').value,
        link: document.getElementById('form-proj-link').value,
        live: document.getElementById('form-proj-live').value,
        description: document.getElementById('form-proj-desc').value
      };
      
      try {
        if(idx!=="")projects.splice(Number(idx),1);
        if(!newProj.title.trim()||projects.some(p=>p.slug===newProj.slug||p.title.trim().toLowerCase()===newProj.title.trim().toLowerCase()))throw Error('Choose a different project title.');
        projects.splice(Number(document.querySelector('#study-position').value)-1,0,newProj);
        localStorage.setItem('custom_projects', JSON.stringify(projects));
        projFormModal.classList.remove('active');
        renderDashboardLists();
        loadProjects();
        if(projectForm.dataset.fromBuilding){
          delete projectForm.dataset.fromBuilding;
          projectForm.dispatchEvent(new CustomEvent('study-saved',{detail:newProj}));
        }
        await syncProjectsToGlobalDB(projects);
      } catch(error){alert(error.message)}
      btn.innerHTML = originalText;
      btn.disabled = false;
    });
  }
  
  // Selected certificate file cache variables
  let selectedCertBase64 = "";
  let selectedCertFile = null;
  
  // Selected blog image cache variables
  let selectedBlogBase64 = "";
  let selectedBlogFile = null;

  // Drag-and-drop / select event listeners for Certificate PDF file
  if (certFileInput) {
    certFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      selectedCertFile = null;
      if (file) {
        if (file.type !== "application/pdf") {
          alert("Please upload a PDF file only!");
          certFileInput.value = "";
          return;
        }
        if (file.size > 10 * 1024 * 1024) {
          alert("File size exceeds 10MB limit!");
          certFileInput.value = "";
          return;
        }
        
        selectedCertFile = file;
        if (certUploadText) certUploadText.textContent = file.name;
        if (certUploadInfo) certUploadInfo.textContent = 'An optimized preview will be created when you save.';
        certUploadZone.style.borderColor = "#10b981";
      }
    });
  }
  
  // Drag-and-drop / select event listeners for Blog Image file
  if (blogFileInput) {
    blogFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (!file.type.startsWith("image/")) {
          alert("Please upload an image file only!");
          blogFileInput.value = "";
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          alert("File size exceeds 5MB limit!");
          blogFileInput.value = "";
          return;
        }
        
        selectedBlogFile = file;
        const reader = new FileReader();
        reader.onload = function(evt) {
          if(selectedBlogFile!==file)return;
          selectedBlogBase64 = evt.target.result;
          if (blogUploadText) blogUploadText.textContent = file.name;
          if (blogUploadInfo) blogUploadInfo.textContent = `Size: ${(file.size / 1024).toFixed(1)} KB (Ready to save)`;
          if (blogUploadZone) {
            blogUploadZone.style.borderColor = "#10b981";
            blogUploadZone.style.background = "rgba(16, 185, 129, 0.05)";
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }


  if (certUploadZone) {
    certUploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      certUploadZone.style.borderColor = "#06b6d4";
      certUploadZone.style.background = "rgba(6, 182, 212, 0.05)";
    });
    
    certUploadZone.addEventListener('dragleave', () => {
      if (selectedCertFile || selectedCertBase64) {
        certUploadZone.style.borderColor = "#10b981";
        certUploadZone.style.background = "rgba(16, 185, 129, 0.05)";
      } else {
        certUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
        certUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
      }
    });
  }

  // Save Certificate Form
  if (certForm) {
    certForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!selectedCertFile && !selectedCertBase64) {
        alert("Please upload a Certificate PDF file!");
        return;
      }
      
      const btn = certForm.querySelector('button');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading & Saving...';
      btn.disabled = true;

      try {
        const file = selectedCertFile;
        const idx = document.getElementById('cert-edit-index').value;
        const snapshot = localStorage.getItem('custom_certificates');
        const certs = portfolioCertificates();
        let certPdfUrl = selectedCertBase64;
        let thumbnail = certs[idx]?.thumbnail;
        if (file) {
          btn.textContent = 'Creating preview...';
          const preview = await certificatePreview(file);
          if (file !== selectedCertFile) throw Error('File changed. Save again.');
          btn.textContent = 'Uploading preview and PDF...';
          const image = await uploadFileToSupabase('certificate-previews', preview);
          try {
            certPdfUrl = (await uploadFileToSupabase('certificates', file)).url;
          } catch (error) {
            await deleteFileFromSupabase(image.path).catch(()=>{});
            throw error;
          }
          thumbnail = image.url;
        }
        if (!ownerActive || file !== selectedCertFile || idx !== document.getElementById('cert-edit-index').value ||
            snapshot !== localStorage.getItem('custom_certificates')) {
          throw Error('The form or certificate list changed. Reopen the certificate and try again.');
        }
        
        const newCert = {
          ...certs[idx], thumbnail, includesAnthropic:true, badgeExplicit:true,
          title: document.getElementById('form-cert-title').value,
          org: document.getElementById('form-cert-org').value,
          badge: document.getElementById('form-cert-badge-type').value,
          category: document.getElementById('cert-kind').value,
          date: document.getElementById('form-cert-date').value,
          pdf: certPdfUrl,
          description: document.getElementById('form-cert-desc').value
        };
        
        if (idx !== "") {
          newCert.homePosition = certs[Number(idx)].homePosition;
          certs[Number(idx)] = newCert;
        } else {
          certs.push(newCert);
        }
        
        try {
          localStorage.setItem('custom_certificates', JSON.stringify(certs));
        } catch (storageErr) {
          throw new Error('Browser storage is full. Free up space and try again.');
        }
        certFormModal.classList.remove('active');
        renderDashboardLists();
        loadCertificates();
        
        // Clear file cache
        selectedCertBase64 = "";
        selectedCertFile = null;

        await syncCertificatesToGlobalDB(certs);
      } catch (err) {
        alert('❌ Certificate upload failed: ' + err.message);
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  // Save Blog Form
  if (blogForm) {
    blogForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const btn = blogForm.querySelector('button');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
      btn.disabled = true;

      try {
        let blogImageUrl = selectedBlogBase64;
        if (selectedBlogFile && getSupabaseClient()) {
          const uploaded = await uploadFileToSupabase('blogs', selectedBlogFile);
          blogImageUrl = uploaded.url;
        }

        const idx = document.getElementById('blog-edit-index').value;
        const blogs = JSON.parse(localStorage.getItem('custom_blogs')) || [];
        
        const newBlog = {
          title: document.getElementById('form-blog-title').value,
          date: document.getElementById('form-blog-date').value,
          text: document.getElementById('form-blog-desc').value,
          image: blogImageUrl || "blog1.jpg" // Fallback to default if no image uploaded
        };
        
        if (idx !== "") {
          // If editing, keep the old image if none is provided
          if (!blogImageUrl && blogs[parseInt(idx)].image) {
            newBlog.image = blogs[parseInt(idx)].image;
          }
          blogs[parseInt(idx)] = newBlog;
        } else {
          blogs.push(newBlog);
        }
        
        try {
          localStorage.setItem('custom_blogs', JSON.stringify(blogs));
        } catch (storageErr) {
          throw new Error('Browser storage is full. Free up space and try again.');
        }
        blogFormModal.classList.remove('active');
        renderDashboardLists();
        loadBlogs();
        
        // Clear file cache
        selectedBlogBase64 = "";
        selectedBlogFile = null;

        await syncBlogsToGlobalDB(blogs);
      } catch (err) {
        alert('❌ Blog upload failed: ' + err.message);
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  const photoInput=document.getElementById('edu-photo');
  const preview=document.getElementById('edu-preview');
  const fit=document.getElementById('edu-fit');
  const status=document.getElementById('edu-status');
  const saveEdu=document.getElementById('btn-save-education');
  const resetPhoto=document.getElementById('edu-reset');
  let draft;
  function showPhoto(url){
    preview.hidden=!url;
    if(url)preview.src=url;
    else preview.removeAttribute('src');
    preview.classList.toggle('logo',fit.value==='contain');
  }
  // Postgres JSONB can return object keys in a different order after a write.
  function educationVersion(value){
    return JSON.stringify(value,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))) : v);
  }
  function prepareEducation(){
    if(draft?.url)URL.revokeObjectURL(draft.url);
    const snapshot=localStorage.getItem('custom_education');
    const idx=document.getElementById('education-edit-index').value;
    const record=JSON.parse(snapshot || '[]')[idx] || {};
    const campus=campusName(record.institution);
    draft={snapshot,idx,record,original:campus ? campus+'.webp' : ''};
    photoInput.value='';
    fit.value=record.campusFit || (campus==='bhashyam'?'contain':'cover');
    showPhoto(safeAsset(record.campusImage)||draft.original);
    status.textContent='Optional • JPG, PNG or WebP up to 10 MB. Optimized automatically.';
  }
  fit.onchange=()=>preview.classList.toggle('logo',fit.value==='contain');
  resetPhoto.onclick=()=>{
    prepareEducation();
    draft.reset=true;
    fit.value=draft.original==='bhashyam.webp'?'contain':'cover';
    showPhoto(draft.original);
    status.textContent='Save to restore the default image.';
  };
  photoInput.onchange=async()=>{
    const file=photoInput.files[0];
    if(!file)return;
    const current=draft;
    saveEdu.disabled=true;
    status.textContent='Optimizing image…';
    let bitmap;
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)
        throw Error('Choose a JPG, PNG or WebP up to 10 MB.');
      bitmap=await createImageBitmap(file);
      const scale=Math.min(1,960/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));
      if(!blob)throw Error('Unable to optimize image.');
      if(current!==draft||photoInput.files[0]!==file)return;
      if(current.url)URL.revokeObjectURL(current.url);
      current.file=new File([blob],blob.type==='image/webp'?'campus.webp':'campus.png',{type:blob.type});
      current.url=URL.createObjectURL(blob);
      current.reset=false;
      fit.value=bitmap.width/bitmap.height<1.15?'contain':'cover';
      showPhoto(current.url);
      status.textContent='Optimized • '+Math.ceil(blob.size/1024)+' KB. Save to publish.';
    }catch(error){
      if(current===draft && photoInput.files[0]===file){
        prepareEducation();
        status.textContent=error.message;
      }
    }finally{
      bitmap?.close();
      if(current!==draft || photoInput.files[0]===file)saveEdu.disabled=false;
    }
  };

  educationForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!ownerActive||saveEdu.disabled)return;
    const current=draft;
    const {idx,snapshot,record,file,reset}=current;
    const education=JSON.parse(snapshot || '[]');
    const entry={...record};
    for(const [key,id] of Object.entries({degree:'degree',institution:'institution',duration:'duration',description:'desc'}))
      entry[key]=document.getElementById('form-edu-'+id).value;
    if(reset){delete entry.campusImage;delete entry.campusFit}
    if(file||entry.campusImage)entry.campusFit=fit.value;
    if(idx==='')education.push(entry);
    else education[idx]=entry;
    const controls=[...educationForm.elements];
    controls.forEach(el=>el.disabled=true);
    status.textContent='Saving education…';
    const conflict='Education changed. Refresh and reopen the entry before saving.';
    try{
      const table=()=>getSupabaseClient().from(window.SUPABASE_CONFIG.table || 'portfolio_store');
      const {data,error}=await table().select('value,updated_at').eq('key','education_data').maybeSingle();
      if(error)throw Error('Could not verify saved education. Try again.');
      if(data && educationVersion(data.value)!==educationVersion(JSON.parse(snapshot)))throw Error(conflict);
      if(file)entry.campusImage=(await uploadFileToSupabase('education',file)).url;
      if(!ownerActive||current!==draft||!eduFormModal.classList.contains('active')||
          localStorage.getItem('custom_education')!==snapshot)throw Error(conflict);
      const row={value:education,updated_at:new Date().toISOString()};
      const write=data ? table().update(row).eq('key','education_data').eq('updated_at',data.updated_at)
                       : table().insert({...row,key:'education_data'});
      const result=await write.select('key').single();
      if(result.error||!result.data)throw Error('Save could not be confirmed. Refresh before retrying.');
      localStorage.setItem('custom_education',JSON.stringify(education));
      localStorage.removeItem('education_data_pending');
      if(current===draft){
        eduFormModal.classList.remove('active');
        if(current.url)URL.revokeObjectURL(current.url);
      }
      renderDashboardLists();
      loadEducation();
    }catch(error){
      if(current===draft)status.textContent=error.message;
    }finally{
      controls.forEach(el=>el.disabled=false);
    }
  });

  // Resume Upload Handling
  let selectedResumeBase64 = null;
  let selectedResumeFile = null;
  let selectedResumeName = "";

  if (resumeFileInput) {
    resumeFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.type !== "application/pdf") {
          alert("Please upload a PDF file only!");
          resumeFileInput.value = "";
          return;
        }
        if (file.size > 10 * 1024 * 1024) {
          alert("File size exceeds 10MB limit!");
          resumeFileInput.value = "";
          return;
        }
        
        selectedResumeFile = file;
        selectedResumeName = file.name;
        const reader = new FileReader();
        reader.onload = function(evt) {
          if(selectedResumeFile!==file)return;
          selectedResumeBase64 = evt.target.result;
          if (uploadZoneText) uploadZoneText.textContent = file.name;
          if (uploadFileInfo) uploadFileInfo.textContent = `Size: ${(file.size / 1024).toFixed(1)} KB (Ready to save)`;
          if (resumeUploadZone) {
            resumeUploadZone.style.borderColor = "#10b981";
            resumeUploadZone.style.background = "rgba(16, 185, 129, 0.05)";
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (resumeUploadZone) {
    resumeUploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      resumeUploadZone.style.borderColor = "#06b6d4";
      resumeUploadZone.style.background = "rgba(6, 182, 212, 0.05)";
    });
    
    resumeUploadZone.addEventListener('dragleave', () => {
      if (selectedResumeFile || selectedResumeBase64) {
        resumeUploadZone.style.borderColor = "#10b981";
        resumeUploadZone.style.background = "rgba(16, 185, 129, 0.05)";
      } else {
        resumeUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
        resumeUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
      }
    });
  }

  // Save Resume Form (Supabase Storage + DB sync)
  if (resumeForm) {
    resumeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!selectedResumeFile && !selectedResumeBase64) {
        alert("Please select a PDF file first!");
        return;
      }
      
      const btn = resumeForm.querySelector('button');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading & Syncing...';
      btn.disabled = true;
      
      try {
        if (!getSupabaseClient()) {
          throw new Error("Supabase is not configured in supabase-config.js");
        }

        const uploaded = await uploadFileToSupabase('resumes', selectedResumeFile);
        const ok = await dbSet('resume_data', {
          filename: uploaded.name,
          url: uploaded.url,
          path: uploaded.path
        });
        if (!ok) throw new Error("Database sync failed");

        // Retain prior uploads so replacing a resume cannot break existing links.

        // Cache URL locally
        localStorage.setItem('custom_resume_data', uploaded.url);
        localStorage.setItem('custom_resume_filename', uploaded.name);
        localStorage.setItem('custom_resume_path', uploaded.path);
        
        const downloadLink = document.getElementById('resume-download-link');
        if (downloadLink) {
          downloadLink.href = uploaded.url;
          downloadLink.textContent = "Download Résumé";
          downloadLink.download = 'Phaneendra-Resume.pdf';
        }

        alert('✅ Resume uploaded to Supabase and synchronized across all devices!');
        if (resumeUploadZone) {
          resumeUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
          resumeUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
        }
        selectedResumeBase64 = null;
        selectedResumeFile = null;
        selectedResumeName = "";
        openDashboard(); // refresh filename display
      } catch (err) {
        console.warn("Failed to sync resume to Supabase:", err);
        alert('Resume sync failed. Your previous resume was not replaced locally. '+err.message);
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  // Delete Resume Trigger
  if (btnDeleteResume) {
    btnDeleteResume.addEventListener('click', async () => {
      if (!confirm("Are you sure you want to delete your resume? This will permanently remove it from all devices and restore the bundled PDF on the live website.")) {
        return;
      }
      
      const originalText = btnDeleteResume.innerHTML;
      btnDeleteResume.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
      btnDeleteResume.disabled = true;
      
      const oldPath = localStorage.getItem('custom_resume_path');

      try {
        const ok = await dbSet('resume_data', {});
        if (!ok) throw new Error('Delete sync failed');
        localStorage.removeItem('custom_resume_data');
        localStorage.removeItem('custom_resume_filename');
        localStorage.removeItem('custom_resume_path');
        document.getElementById('resume-download-link').href = defaultResumeUrl;
        const removed = !oldPath || await deleteFileFromSupabase(oldPath).catch(()=>false);
        alert(removed ? 'Bundled résumé restored.' : 'Bundled résumé restored. The previous upload remains in storage.');
        selectedResumeBase64 = null;
        selectedResumeFile = null;
        selectedResumeName = "";
        if (resumeFileInput) resumeFileInput.value = "";
        openDashboard();
      } catch (err) {
        console.warn("Failed to sync resume deletion to Supabase:", err);
        alert('⚠️ Resume reset could not be confirmed. Refresh to check the current resume.');
        openDashboard();
      } finally {
        btnDeleteResume.innerHTML = originalText;
        btnDeleteResume.disabled = false;
      }
    });
  }
  
  // Add Project Trigger
  if (btnAddProject) {
    btnAddProject.addEventListener('click', () => {
      delete projectForm.dataset.fromBuilding;
      document.getElementById('project-form-title').textContent = "Add Project";
      document.getElementById('project-edit-index').value = "";
      document.getElementById('form-proj-title').value = "";
      document.getElementById('form-proj-category').value = "";
      document.getElementById('form-proj-link').value = "";
      document.getElementById('form-proj-live').value = "";
      document.getElementById('form-proj-desc').value = "";
      populateStudy({},projectRecords().length);
      projFormModal.classList.add('active');
    });
  }
  
  // Add Cert Trigger
  if (btnAddCert) {
    btnAddCert.addEventListener('click', () => {
      document.getElementById('cert-form-title').textContent = "Add Certificate";
      document.getElementById('cert-edit-index').value = "";
      document.getElementById('form-cert-title').value = "";
      document.getElementById('form-cert-org').value = "";
      document.getElementById('cert-kind').value = 'Hackathon';
      document.getElementById('form-cert-badge-type').value = "cyan";
      document.getElementById('form-cert-date').value = "";
      document.getElementById('form-cert-desc').value = "";
      
      // Reset upload zone
      selectedCertBase64 = "";
      selectedCertFile = null;
      if (certUploadText) certUploadText.textContent = "Drag & Drop or Click to Upload PDF";
      if (certUploadInfo) certUploadInfo.textContent = "PDF up to 10 MB with automatic preview";
      if (certUploadZone) {
        certUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
        certUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
      }
      if (certFileInput) certFileInput.value = "";
      
      certFormModal.classList.add('active');
    });
  }

  // Add Education Trigger
  if (btnAddEducation) {
    btnAddEducation.addEventListener('click', () => {
      document.getElementById('education-form-title').textContent = "Add Education";
      document.getElementById('education-edit-index').value = "";
      document.getElementById('form-edu-degree').value = "";
      document.getElementById('form-edu-institution').value = "";
      document.getElementById('form-edu-duration').value = "";
      document.getElementById('form-edu-desc').value = "";
      prepareEducation();
      eduFormModal.classList.add('active');
    });
  }

  // Add Blog Trigger
  if (btnAddBlog) {
    btnAddBlog.addEventListener('click', () => {
      document.getElementById('blog-form-title').textContent = "Add Blog";
      document.getElementById('blog-edit-index').value = "";
      document.getElementById('form-blog-title').value = "";
      document.getElementById('form-blog-date').value = "";
      document.getElementById('form-blog-desc').value = "";
      
      // Reset upload zone
      selectedBlogFile = null;
      selectedBlogBase64 = "";
      if (blogUploadText) blogUploadText.textContent = "Drag & Drop or Click to Upload Image";
      if (blogUploadInfo) blogUploadInfo.textContent = "Maximum size: 5MB";
      if (blogUploadZone) {
        blogUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
        blogUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
      }
      if (blogFileInput) blogFileInput.value = "";
      
      blogFormModal.classList.add('active');
    });
  }

  // Edit handlers
  window.editProject = function(idx) {
    delete projectForm.dataset.fromBuilding;
    const projects = projectRecords();
    const p = projects[idx];
    if (p) {
      document.getElementById('project-form-title').textContent = "Edit Project";
      document.getElementById('project-edit-index').value = idx;
      document.getElementById('form-proj-title').value = p.title;
      document.getElementById('form-proj-category').value = p.tag;
      document.getElementById('form-proj-link').value = p.link;
      document.getElementById('form-proj-live').value = p.live || "";
      document.getElementById('form-proj-desc').value = p.description;
      populateStudy(p,idx);
      projFormModal.classList.add('active');
    }
  };
  
  window.editCertificate = function(idx) {
    const certs = portfolioCertificates();
    const c = certs[idx];
    if (c) {
      document.getElementById('cert-form-title').textContent = "Edit Certificate";
      document.getElementById('cert-edit-index').value = idx;
      document.getElementById('form-cert-title').value = c.title;
      document.getElementById('form-cert-org').value = c.org;
      document.getElementById('cert-kind').value = c.category || 'Hackathon';
      document.getElementById('form-cert-badge-type').value = c.badge;
      document.getElementById('form-cert-date').value = c.date;
      document.getElementById('form-cert-desc').value = c.description;
      
      // Set existing PDF payload in cache and style the upload zone
      selectedCertBase64 = c.pdf || "";
      selectedCertFile = null;
      if (certUploadText) {
        certUploadText.textContent = c.title ? `${plain(c.title)}.pdf` : "Existing PDF Certificate Loaded";
      }
      if (certUploadInfo) certUploadInfo.textContent = "Drag & Drop a new PDF to replace it";
      if (certUploadZone) {
        certUploadZone.style.borderColor = "#06b6d4";
        certUploadZone.style.background = "rgba(6, 182, 212, 0.05)";
      }
      if (certFileInput) certFileInput.value = "";
      
      certFormModal.classList.add('active');
    }
  };

  window.editEducation = function(idx) {
    const education = JSON.parse(localStorage.getItem('custom_education')) || [];
    const e = education[idx];
    if (e) {
      document.getElementById('education-form-title').textContent = "Edit Education";
      document.getElementById('education-edit-index').value = idx;
      document.getElementById('form-edu-degree').value = e.degree;
      document.getElementById('form-edu-institution').value = e.institution;
      document.getElementById('form-edu-duration').value = e.duration;
      document.getElementById('form-edu-desc').value = e.description;
      prepareEducation();
      eduFormModal.classList.add('active');
    }
  };

  window.editBlog = function(idx) {
    const blogs = JSON.parse(localStorage.getItem('custom_blogs')) || [];
    const b = blogs[idx];
    if (b) {
      document.getElementById('blog-form-title').textContent = "Edit Blog";
      document.getElementById('blog-edit-index').value = idx;
      document.getElementById('form-blog-title').value = b.title;
      document.getElementById('form-blog-date').value = b.date;
      document.getElementById('form-blog-desc').value = b.text;
      
      selectedBlogFile = null;
      selectedBlogBase64 = b.image || "";
      if (blogUploadText) {
        blogUploadText.textContent = selectedBlogBase64 && selectedBlogBase64 !== "blog1.jpg" ? "Existing Image Loaded" : (selectedBlogBase64 === "blog1.jpg" ? "blog1.jpg" : "Drag & Drop or Click to Upload Image");
      }
      if (blogUploadInfo) blogUploadInfo.textContent = "Drag & Drop a new image to replace it";
      if (blogUploadZone) {
        blogUploadZone.style.borderColor = "#06b6d4";
        blogUploadZone.style.background = "rgba(6, 182, 212, 0.05)";
      }
      if (blogFileInput) blogFileInput.value = "";
      
      blogFormModal.classList.add('active');
    }
  };
  
  // --- Profile Management Logic ---
  let selectedProfileImageBase64 = "";
  let selectedProfileFile = null;

  const profileForm = document.getElementById('admin-profile-form');
  const profileFileInput = document.getElementById('form-profile-file');
  const profileUploadText = document.getElementById('profile-upload-text');
  const profileUploadInfo = document.getElementById('profile-upload-info');
  const profileUploadZone = document.getElementById('profile-upload-zone');

  function populateProfileForm() {
    const profile = JSON.parse(localStorage.getItem('custom_profile')) || defaultProfile;
    
    const fields = {
      'form-profile-name': profile.name,
      'form-profile-fullname': profile.fullName,
      'form-profile-subtitle': profile.subtitle,
      'form-profile-bio': profile.bio,
      'form-profile-email': profile.email,
      'form-profile-github': profile.github,
      'form-profile-linkedin': profile.linkedin,
      'form-profile-instagram': profile.instagram
    };
    
    for (const [id, value] of Object.entries(fields)) {
      const el = document.getElementById(id);
      if (el) el.value = value || '';
    }
    
    const rolesEl = document.getElementById('form-profile-roles');
    if (rolesEl) {
      rolesEl.value = (profile.roles || []).join('\n');
    }
    
    // Pre-select active theme radio button
    const activeTheme = profile.theme || 'default';
    const radios = document.getElementsByName('website-theme');
    radios.forEach(radio => {
      if (radio.value === activeTheme) {
        radio.checked = true;
      }
    });

    selectedProfileFile = null;
    if(profileFileInput)profileFileInput.value='';
    selectedProfileImageBase64 = profile.image || 'profile.jpg';
    if (profileUploadText) {
      profileUploadText.textContent = profile.image ? (profile.image.startsWith('data:') ? 'Custom profile image active' : profile.image) : "Drag & Drop or Click to Upload Image";
    }
    if (profileUploadInfo) {
      profileUploadInfo.textContent = profile.image ? "Upload a new image to replace it" : "Recommended: Square ratio, maximum size 1MB";
    }
    if (profileUploadZone) {
      if (profile.image) {
        profileUploadZone.style.borderColor = "#06b6d4";
        profileUploadZone.style.background = "rgba(6, 182, 212, 0.02)";
      } else {
        profileUploadZone.style.borderColor = "rgba(6, 182, 212, 0.3)";
        profileUploadZone.style.background = "rgba(var(--glass-rgb), 0.01)";
      }
    }
  }

  // Bind file input change for profile photo
  if (profileFileInput) {
    profileFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 1024 * 1024) { // 1MB limit for local storage
          alert("Image file size is too large! Maximum limit is 1MB.");
          profileFileInput.value = "";
          return;
        }
        selectedProfileFile = file;
        const reader = new FileReader();
        reader.onload = function(evt) {
          if(selectedProfileFile!==file)return;
          selectedProfileImageBase64 = evt.target.result;
          if (profileUploadText) {
            profileUploadText.textContent = `Selected: ${file.name}`;
          }
          if (profileUploadInfo) {
            profileUploadInfo.textContent = `Size: ${(file.size / 1024).toFixed(1)} KB (Ready to save)`;
          }
          if (profileUploadZone) {
            profileUploadZone.style.borderColor = "#06b6d4";
            profileUploadZone.style.background = "rgba(6, 182, 212, 0.05)";
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Submit Profile Form (Local storage + KVDB Sync)
  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const btn = profileForm.querySelector('button');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving & Syncing...';
      btn.disabled = true;

      // Retrieve selected theme
      let selectedTheme = "default";
      const radios = document.getElementsByName('website-theme');
      for (const radio of radios) {
        if (radio.checked) {
          selectedTheme = radio.value;
          break;
        }
      }
      
      let profileImageUrl = selectedProfileImageBase64 || "profile.jpg";
      if (selectedProfileFile && getSupabaseClient()) {
        try {
          const uploaded = await uploadFileToSupabase('profiles', selectedProfileFile);
          profileImageUrl = uploaded.url;
          selectedProfileImageBase64 = uploaded.url;
          selectedProfileFile = null;
        } catch (uploadErr) {
          btn.innerHTML=originalText;
          btn.disabled=false;
          alert('Image upload failed. Your existing profile is unchanged. '+uploadErr.message);
          return;
        }
      }

      const updatedProfile = {
        name: document.getElementById('form-profile-name').value.trim(),
        fullName: document.getElementById('form-profile-fullname').value.trim(),
        subtitle: document.getElementById('form-profile-subtitle').value.trim(),
        roles: document.getElementById('form-profile-roles').value.split('\n').map(r => r.trim()).filter(r => r.length > 0),
        bio: document.getElementById('form-profile-bio').value.trim(),
        email: document.getElementById('form-profile-email').value.trim(),
        github: document.getElementById('form-profile-github').value.trim(),
        linkedin: document.getElementById('form-profile-linkedin').value.trim(),
        instagram: document.getElementById('form-profile-instagram').value.trim(),
        theme: selectedTheme,
        image: profileImageUrl
      };
      
      // Save locally
      try{localStorage.setItem('custom_profile', JSON.stringify(updatedProfile))}
      catch{
        btn.innerHTML=originalText;
        btn.disabled=false;
        alert('Profile could not be saved. Check browser storage.');
        return;
      }
      loadProfile();
      
      // Sync to Supabase
      try {
        const ok = await syncCachedRecord('profile_data', updatedProfile);
        if (ok) {
          alert('✅ Profile details updated and synchronized to Supabase on all devices!');
        } else {
          throw new Error("Sync failed");
        }
      } catch (err) {
        console.warn("Supabase sync failed for profile, saved locally:", err);
        alert('⚠️ Profile saved locally (offline cache active), but Supabase sync failed.');
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  // Logout Trigger
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      endAdminSession();
      dashboardModal.classList.remove('active');
    });
  }
  
  if (btnExportConfig) {
    btnExportConfig.addEventListener('click', () => {
      const projects = JSON.stringify(projectRecords());
      const certs = localStorage.getItem('custom_certificates');
      const education = localStorage.getItem('custom_education');
      const profile = localStorage.getItem('custom_profile') || JSON.stringify(defaultProfile);
      
      const configText = `// Copy and replace the database arrays at the beginning of script.js to make your edits permanent!

const defaultProfile = ${profile};

const defaultProjects = ${projects};

const defaultCerts = ${certs};

const defaultEducation = ${education};`;
      
      exportDataJson.value = configText;
      exportModal.classList.add('active');
    });
  }
  
  // Copy to clipboard
  if (btnCopyExport && exportDataJson) {
    btnCopyExport.addEventListener('click', () => {
      exportDataJson.select();
      document.execCommand('copy');
      btnCopyExport.innerHTML = '<i class="fas fa-check"></i> Copied!';
      setTimeout(() => {
        btnCopyExport.innerHTML = '<i class="far fa-copy"></i> Copy Configuration Code';
      }, 2000);
    });
  }
})();

// ===== FLOATING AI PORTFOLIO CHATBOT ASSISTANT =====
(function() {
  const bubble = document.getElementById('ai-chat-bubble');
  const windowEl = document.getElementById('ai-chat-window');
  const closeBtn = document.getElementById('close-ai-chat');
  const chatBody = document.getElementById('ai-chat-body');
  const chatHistory = document.getElementById('ai-chat-history');
  const chatInput = document.getElementById('ai-chat-input');
  const sendBtn = document.getElementById('send-ai-message');
  const suggestions = document.getElementById('chat-suggestions');
  const toggleVoiceBtn = document.getElementById('toggle-ai-voice');

  if (!bubble || !windowEl) return;

  // Speech synthesis state (default to enabled, cached in localStorage)
  let isSpeechEnabled = localStorage.getItem('ai_speech_enabled') !== 'false';
  
  // Update toggle button icon state based on isSpeechEnabled
  const updateVoiceIcon = () => {
    if (!toggleVoiceBtn) return;
    toggleVoiceBtn.setAttribute('aria-pressed', String(isSpeechEnabled));
    toggleVoiceBtn.title = isSpeechEnabled ? 'Mute voice' : 'Enable voice';
    toggleVoiceBtn.hidden = !('speechSynthesis' in window);
  };

  // Speak the chatbot response using Web Speech Synthesis API
  const speakResponse = (text) => {
    if (!isSpeechEnabled) return;
    if ('speechSynthesis' in window) {
      // Cancel active speaking to avoid overlap
      window.speechSynthesis.cancel();
      
      // Clean up text by stripping HTML tags and emoticons for clean TTS reading
      let cleanText = text
        .replace(/<[^>]*>/g, ' ')
        .replace(/👉|👋|🤖|💻|📧|📚|🏆|🛠️|🚀|📊|✨|🔥|💖|💔|✅|🎓/g, '')
        .replace(/\s+/g, ' ')
        .trim();
        
      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();
      
      // Filter English voices
      const engVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
      
      // Look for beautiful female English voices in order of premium preference
      let selectedVoice = engVoices.find(v => {
        const name = v.name.toLowerCase();
        return name.includes('google us english') || name.includes('samantha') || name.includes('zira') || name.includes('female') || name.includes('natural');
      });
      
      // Fallback 1: Any soft English voice with female name indicators
      if (!selectedVoice) {
        selectedVoice = engVoices.find(v => {
          const name = v.name.toLowerCase();
          return name.includes('female') || name.includes('susan') || name.includes('hazel') || name.includes('heera') || name.includes('linda') || name.includes('kathy') || name.includes('sally');
        });
      }
      
      // Fallback 2: First en-US voice
      if (!selectedVoice) {
        selectedVoice = engVoices.find(v => v.lang.toLowerCase().startsWith('en-us'));
      }
      
      // Fallback 3: First available English voice
      if (!selectedVoice) {
        selectedVoice = engVoices[0];
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      
      // Setup warm, human-like voice characteristics
      utterance.pitch = 1.15; // Slightly higher pitch for a very clear and soft voice
      utterance.rate = 0.98; // Very slightly slower rate for optimal clarity and premium tone
      window.speechSynthesis.speak(utterance);
    }
  };

  // Pre-load and cache voices asynchronously (specifically helpful for Chrome)
  if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  // Sync initial icon state
  updateVoiceIcon();

  // Voice toggle action
  if (toggleVoiceBtn) {
    toggleVoiceBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      isSpeechEnabled = !isSpeechEnabled;
      localStorage.setItem('ai_speech_enabled', isSpeechEnabled);
      updateVoiceIcon();
      
      if (isSpeechEnabled) {
        speakResponse("Voice active");
      } else {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
    });
  }

  const newChat = document.getElementById('new-chat');
  let pendingReply;
  let pendingScroll;
  function stopAudio() {
    window.speechSynthesis?.cancel();
    recognition?.abort();
  }
  function minimize() {
    windowEl.classList.remove('active');
    windowEl.inert = true;
    bubble.setAttribute('aria-expanded','false');
    clearTimeout(pendingScroll);
    stopAudio();
    requestAnimationFrame(() => {
      if (windowEl.inert) bubble.focus({preventScroll:true});
    });
  }
  bubble.addEventListener('click', () => {
    if (windowEl.classList.contains('active')) return minimize();
    windowEl.inert = false;
    windowEl.classList.add('active');
    bubble.setAttribute('aria-expanded','true');
    const target = matchMedia('(pointer: coarse)').matches ? closeBtn : chatInput;
    const previous = document.activeElement;
    setTimeout(() => {
      if (!windowEl.inert && (document.activeElement === previous || document.activeElement === document.body)) {
        target.focus({preventScroll:true});
      }
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
  });
  closeBtn.addEventListener('click', minimize);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !windowEl.inert && !document.querySelector('dialog[open], .admin-modal.active')) minimize();
  });
  newChat.addEventListener('click', () => {
    clearTimeout(pendingReply);
    clearTimeout(pendingScroll);
    pendingReply = null;
    stopAudio();
    windowEl.classList.remove('in-conversation');
    chatHistory.replaceChildren();
    chatInput.value = '';
    chatBody.scrollTop = 0;
    chatInput.focus({preventScroll:true});
  });

  // Get dynamic content from site configuration
  const getAIContext = () => {
    const profile = JSON.parse(localStorage.getItem('custom_profile')) || {
      name: "PHANEENDRA",
      roles: "Full Stack Developer\nAI & ML Engineer",
      bio: "I'm Phaneendra, a passionate CSE student specializing in AI & ML. As a full-stack developer, I craft seamless digital experiences.",
      email: "Phanee2005@gmail.com",
      github: "https://github.com/Phaneendra1228",
      linkedin: "https://www.linkedin.com/in/jujjavarapu-naga-venkata-phaneendra-7416a232a/"
    };
    
    const projects = projectRecords();
    const certs = portfolioCertificates();
    
    return { profile, projects, certs };
  };

  // Add message bubble to chat
  const appendMessage = (sender, content, isHtml = false) => {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-message ${sender}-message`;
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'msg-bubble';
    if (isHtml) {
      bubbleDiv.innerHTML = content;
    } else {
      bubbleDiv.textContent = content;
    }
    
    const timeSpan = document.createElement('span');
    timeSpan.className = 'msg-time';
    const now = new Date();
    timeSpan.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    msgDiv.appendChild(bubbleDiv);
    msgDiv.appendChild(timeSpan);
    
    if (chatHistory) {
      chatHistory.appendChild(msgDiv);
    }
    
    return msgDiv;
  };

  // Show thinking indicator
  const showThinking = () => {
    const thinkingDiv = document.createElement('div');
    thinkingDiv.className = 'chat-message ai-message';
    thinkingDiv.id = 'ai-thinking';
    
    const loader = document.createElement('div');
    loader.className = 'thinking-bubble';
    loader.innerHTML = '<span></span><span></span><span></span>';
    
    thinkingDiv.appendChild(loader);
    
    if (chatHistory) {
      chatHistory.appendChild(thinkingDiv);
    }
    chatBody.scrollTop = chatBody.scrollHeight;
  };

  const removeThinking = () => {
    const thinking = document.getElementById('ai-thinking');
    if (thinking) thinking.remove();
  };

  const processQuery = (rawQuery) => {
    const query = rawQuery.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
    const { profile, projects, certs } = getAIContext();
    
    // Greeting
    if (query === '' || ['hi', 'hello', 'hey', 'greetings', 'sup', 'yo'].some(w => query.startsWith(w)) || ['who are you', 'purpose', 'about', 'assistant'].some(w => query.includes(w))) {
      return `Hello! 👋 I'm Phaneendra's AI Assistant, built specifically to guide you through his work and tech profile. <br><br>You can ask me about his projects, skills, certificates, resume, or how to contact him. What are you interested in?`;
    }
    
    // Resume download / CV
    if (['resume', 'cv', 'pdf', 'biodata'].some(w => query.includes(w))) {
      return 'You can download Phaneendra&rsquo;s r&eacute;sum&eacute; directly here.<br><button class="chat-resume">Download r&eacute;sum&eacute; &darr;</button>';
    }

    if (['contact', 'hire', 'email', 'phone', 'job', 'reach', 'linkedin', 'insta', 'mail'].some(w => query.includes(w))) {
      return '<strong>Get in touch</strong><br>Phaneendra is open to internships and collaborations.<br><br><a href="mailto:' + plain(profile.email) + '">' + plain(profile.email) + '</a><br><a href="' + plain(websiteLink(profile.linkedin)) + '" target="_blank" rel="noopener">LinkedIn &#8599;</a><br><a href="' + plain(websiteLink(profile.github)) + '" target="_blank" rel="noopener">GitHub &#8599;</a>';
    }

    // Hobbies / Interests
    if (['hobby', 'interest', 'music', 'ride', 'game', 'motorcycle', 'coding', 'learn'].some(w => query.includes(w))) {
      return `Phaneendra has dynamic interests both inside and outside of tech! <br><br>
        💻 Coding & Learning: Constant focus on advanced full-stack systems and neural network architectures.<br>
        🏍️ Riding: Loves exploring the streets and scenic routes on motorbikes.<br>
        🎮 Gaming: Enjoys immersive digital environments and competitive gameplay.<br>
        🎵 Music: Relaxes and stays inspired by tuning into premium background beats.<br><br>
        You can see his interests highlighted with beautiful interactive cards under the About Me section!`;
    }

    // Location
    if (['location', 'live', 'city', 'address', 'where', 'india', 'hyderabad'].some(w => query.includes(w))) {
      return `Phaneendra lives in Hyderabad, India! 🇮🇳 <br><br>It's one of India's major high-tech hubs, providing a great ecosystem for tech innovation and software engineering.`;
    }

    // Hackathons
    if (['avinya', 'anurag', 'codestorm', 'techknow', 'hackathon'].some(w => query.includes(w))) {
      return `Phaneendra is highly passionate about hackathons! Here are the ones he has excelled in:<br><br>
        🏆 AVINYA 2K25 (Anurag University): A national-level 24-hour hackathon where he engineered AI-driven solutions on 18th - 19th September 2025.<br>
        🥇 Fresher's CodeStorm 2K25 (Narsimha Reddy Engineering College): Secured Second Prize in this intense 8-hour hackathon with team CTRL FREAKS.<br>
        🚀 Techknow 2.0 (Knowvation Learnings): A comprehensive 24-hour hackathon and tech summit in March 2025.`;
    }
    
    // Projects
    if (['project', 'work', 'build', 'app', 'website', 'github', 'demo', 'code'].some(w => query.includes(w))) {
      if (projects.length === 0) {
        return `Phaneendra has built several premium full-stack and AI projects! You can check his live GitHub repositories directly in the Recent Works section of this page.`;
      }
      const projectList = projects.slice(0, 3).map(p => `
        <li style="margin-bottom: 12px; list-style-type: none; border-left: 2px solid var(--accent-color); padding-left: 10px;">
          <strong style="color: var(--heading-color);">${plain(p.title)}</strong> <span style="font-size: 11px; background: rgba(var(--glass-rgb), 0.05); padding: 2px 6px; border-radius: 4px; color: var(--accent-color); font-weight: 600;">${plain(p.tag || "Project")}</span><br>
          <span style="font-size: 13px; color: var(--text-muted);">${plain(p.description || "")}</span><br>
          <a href="#case/${plain(p.slug)}" style="color: var(--accent-color)">Case study →</a>
          ${p.live ? `| <a href="${plain(websiteLink(p.live))}" target="_blank" style="color: var(--accent-color); font-size: 12px; text-decoration: none; font-weight: 500;"><i class="fas fa-external-link-alt"></i> Live Demo</a>` : ''}
        </li>
      `).join('');
      
      return `Here are Phaneendra&rsquo;s featured projects.<br><br>
        <ul style="padding-left: 0;">${projectList}</ul>
        See the Selected Projects section for more details.`;
    }
    
    // Skills
    if (['skill', 'stack', 'language', 'python', 'javascript', 'react', 'html', 'css', 'java', 'ml', 'ai', 'deep', 'tensor', 'fastapi'].some(w => query.includes(w))) {
      return Array.from(document.querySelectorAll('.skill-group'), group => {
        const title = group.querySelector('h3').textContent;
        const names = Array.from(group.querySelectorAll('[data-tooltip]'), item => item.dataset.tooltip);
        return '<strong>' + title + '</strong><br>' + names.join(', ');
      }).join('<br><br>');
    }
    
    // Certificates
    if (['cert', 'award', 'win', 'trophy', 'achieve'].some(w => query.includes(w))) {
      if (certs.length === 0) {
        return `Phaneendra holds multiple achievements and has participated in multiple developer hackathons! You can explore and download his certification documents in the Certificates section below.`;
      }
      const certList = certs.slice(0, 3).map(c => `
        <li style="margin-bottom: 8px; list-style-type: none; border-left: 2px solid #10b981; padding-left: 10px;">
          🏆 <strong>${plain(c.title)}</strong><br>
          <span style="font-size: 12px; color: var(--text-muted);">Organized by ${plain(c.org)} | ${plain(c.date)}</span>
        </li>
      `).join('');
      
      return `Phaneendra is highly active in tech challenges. Here are some of his notable certifications:<br><br>
        <ul style="padding-left: 0;">${certList}</ul>
        You can download and verify the official PDFs directly in the Certificates panel!`;
    }
    
    // Education
    if (['study', 'college', 'school', 'degree', 'edu', 'university', 'btech', 'cse'].some(w => query.includes(w))) {
      return 'Phaneendra is studying computer science and engineering at Narsimha Reddy Engineering College, specializing in AI and machine learning.<br><br><strong>B.Tech &middot; 2024 &ndash; 2028</strong>';
    }
    
    // Jokes / Easter Egg
    if (['joke', 'funny', 'hacker', 'matrix', 'terminal'].some(w => query.includes(w))) {
      const jokes = [
        "Why do programmers wear glasses? Because they can't C#! 🤓",
        "There are 10 types of people in the world: those who understand binary, and those who don't! 💻",
        "Why did the database administrator leave his wife? She had too many one-to-many relationships! 💔",
        "An AI assistant walks into a bar... The bartender says: 'What'll it be?' The AI replies: 'I'm sorry, as a language model, I cannot consume beverages!' 🤖"
      ];
      return jokes[Math.floor(Math.random() * jokes.length)];
    }
    
    // General fallback
    return `I'm not fully sure how to answer that specific question. 🤖<br><br>However, as Phaneendra's personal assistant, I can easily help you with:<br>
      👉 Projects (ask me *'what projects did he build?'*)<br>
      👉 Tech Stack (ask me *'what are his skills?'*)<br>
      👉 Certifications (ask me *'show me his achievements'*)<br>
      👉 Resume (ask me *'can I see his resume?'*)<br>
      👉 Contact (ask me *'how do I email him?'*)`;
  };

  // Scroll Viewport matching user query keywords to spotlight relevant sections
  const performInteractiveScroll = (query) => {
    const scrollMap = {
      'project': '#services',
      'work': '#services',
      'skill': '#skills',
      'stack': '#skills',
      'edu': '#education',
      'study': '#education',
      'college': '#education',
      'cert': '#certificates',
      'award': '#certificates',
      'hack': '#certificates',
      'avinya': '#certificates',
      'anurag': '#certificates',
      'codestorm': '#certificates',
      'techknow': '#certificates',
      'contact': '#contact',
      'hire': '#contact',
      'email': '#contact'
    };
    
    for (const [key, selector] of Object.entries(scrollMap)) {
      if (query.includes(key)) {
        const targetEl = document.querySelector(selector);
        if (targetEl) {
          pendingScroll = setTimeout(() => {
            targetEl.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
          }, 850);
          break; // scroll only to the first matched section
        }
      }
    }
  };

  // Handle message sending
  const handleUserMessage = (text) => {
    if (!text.trim()) return;
    
    if (pendingReply || windowEl.inert) return;
    clearTimeout(pendingScroll);
    windowEl.classList.add('in-conversation');
    // Append user message
    appendMessage('user', text);
    chatInput.value = '';
    
    // Scroll body
    chatBody.scrollTop = chatBody.scrollHeight;
    
    // Show AI typing delay
    showThinking();
    
    // Clear speechSynthesis if user submitted text manually
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    pendingReply = setTimeout(() => {
      pendingReply = null;
      removeThinking();
      const response = processQuery(text);
      const reply = appendMessage('ai', response, true);
      if (windowEl.inert) return;
      speakResponse(response);
      
      const queryClean = text.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
      performInteractiveScroll(queryClean);
      
      const top = reply.offsetTop;
      chatBody.scrollTo({ top: Math.max(0, top - 14), behavior: 'instant' });
    }, 500);
  };

  chatHistory.addEventListener('click', event => {
    if (event.target.closest('.chat-resume')) document.querySelector('#resume-download-link').click();
  });

  // Event Listeners
  sendBtn.addEventListener('click', () => {
    handleUserMessage(chatInput.value);
  });

  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      handleUserMessage(chatInput.value);
    }
  });

  // Suggestion chips handler
  suggestions.addEventListener('click', (e) => {
    const chip = e.target.closest('.suggest-chip');
    if (!chip) return;
    
    const query = chip.getAttribute('data-query');
    let userQuery = '';
    
    if (query === 'projects') userQuery = "Show me Phaneendra's top projects!";
    if (query === 'education') userQuery = 'What is his education?';
    if (query === 'skills') userQuery = "What is his developer tech stack?";
    if (query === 'certs') userQuery = "What certifications does he have?";
    if (query === 'resume') userQuery = "Can I download his professional resume?";
    if (query === 'contact') userQuery = 'How can I contact Phaneendra?';
    
    handleUserMessage(userQuery);
  });

  // --- Speech Recognition (Voice Input Microphone Integration) ---
  const micBtn = document.getElementById('toggle-ai-mic');
  let recognition = null;
  
  if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      
      recognition.onstart = () => {
        if (micBtn) {
          micBtn.classList.add('listening');
          micBtn.title = "Listening...";
        }
        if (chatInput) {
          chatInput.placeholder = "Listening...";
        }
      };
      
      recognition.onend = () => {
        if (micBtn) {
          micBtn.classList.remove('listening');
          micBtn.title = "Speak to AI";
        }
        if (chatInput) {
          chatInput.placeholder = "Type a question...";
        }
      };
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (chatInput) {
          chatInput.value = transcript;
          handleUserMessage(transcript);
        }
      };
      
      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        if (micBtn) {
          micBtn.classList.remove('listening');
        }
      };
    } catch (err) {
      console.warn("Speech recognition initialization failed:", err);
      recognition = null;
    }
  }
  
  if (micBtn) {
    if (recognition) {
      micBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (micBtn.classList.contains('listening')) {
          recognition.stop();
        } else {
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
          recognition.start();
        }
      });
    } else {
      micBtn.style.display = 'none'; // hide microphone button if browser doesn't support STT
    }
  }


})();

// ===== VISITOR ANALYTICS =====
(async function initAnalytics() {
  if (!sessionStorage.getItem('has_visited')) {
    const first_visit=!localStorage.getItem('unique_visitor');
    (async()=>{
      const sb=getSupabaseClient();
      if(!sb)return;
      let country_name=null;
      if(first_visit){
        try{
          const response=await fetch('https://ipapi.co/json/',{signal:AbortSignal.timeout(4000)});
          if(response.ok)country_name=(await response.json()).country_name||null;
        }catch{}
      }
      const {error}=await sb.rpc('portfolio_visit',{first_visit,country_name});
      if(!error){
        sessionStorage.setItem('has_visited','true');
        localStorage.setItem('unique_visitor','true');
      }
    })().catch(()=>{});
  }
  // Admin Panel Analytics Reload Logic
  function renderCountries(countriesObj) {
    const listEl = document.getElementById('stat-countries-list');
    if (!listEl) return;
    
    if (!countriesObj || Object.keys(countriesObj).length === 0) {
      listEl.innerHTML = '<p style="color: var(--text-muted); font-size: 14px;">No location data yet.</p>';
      return;
    }
    
    const sorted = Object.entries(countriesObj).sort((a, b) => b[1] - a[1]);
    listEl.innerHTML = sorted.map(([country, count]) => `
      <div style="display: flex; justify-content: space-between; padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px;">
        <span style="color: var(--text-main); font-size: 14px; font-weight: 500;">${plain(country)}</span>
        <span style="color: var(--accent-color); font-weight: 700;">${plain(count)}</span>
      </div>
    `).join('');
  }

  const btnReloadAnalytics = document.getElementById('btn-reload-analytics');
  if (btnReloadAnalytics) {
    btnReloadAnalytics.addEventListener('click', async () => {
      btnReloadAnalytics.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
      try {
        const payload = await dbGet('analytics');
        if (!document.getElementById('admin-dashboard-modal')?.classList.contains('active')) return;
        let data = (payload && typeof payload === 'object') ? payload : { views: 0, visitors: 0, countries: {} };
        const elVisitors = document.getElementById('stat-unique-visitors');
        if (elVisitors) elVisitors.textContent = data.visitors || 0;
        
        renderCountries(data.countries);
      } catch (err) {
        console.warn(err);
      } finally {
        btnReloadAnalytics.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
      }
    });
    
  }
})();

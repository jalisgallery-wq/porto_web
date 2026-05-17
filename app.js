// Konfigurasi Supabase
const SUPABASE_URL = 'https://vqcxkfwcqiaappqnjspp.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxY3hrZndjcWlhYXBwcW5qc3BwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMTI4MjcsImV4cCI6MjA5NDU4ODgyN30._0U6nC3Les8vnN-t__N3Nbj0PeccoGE0W6CefUrt_5E';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 1. FUNGSI UNTUK MENGAMBIL DATA PROYEK & SKILLS (JOIN QUERY)
async function fetchProjects(categoryFilter = 'all') {
    const grid = document.getElementById('project-grid');
    grid.innerHTML = '<p class="text-center col-span-full text-gray-400">Mengambil data portofolio...</p>';

    // Query ini menarik data dari: projects -> project_skills -> skills
    let query = supabaseClient
        .from('projects')
        .select(`
            id,
            title,
            description,
            category,
            image_url,
            link,
            project_skills (
                skills (
                    name
                )
            )
        `);

    // Pastikan nama kolom 'category' sudah kamu perbaiki dari typo 'catcgory' ya!
    if (categoryFilter !== 'all') {
        query = query.eq('category', categoryFilter);
    }

    const { data: projects, error } = await query;

    if (error) {
        console.error('Error fetching data:', error);
        grid.innerHTML = '<p class="text-red-500 text-center col-span-full">Gagal memuat data dari database.</p>';
        return;
    }

    renderProjects(projects);
}

// 2. FUNGSI UNTUK MERENDER KARTU PROYEK KE HTML
function renderProjects(projects) {
    const grid = document.getElementById('project-grid');
    grid.innerHTML = '';

    if (projects.length === 0) {
        grid.innerHTML = '<p class="text-center col-span-full text-gray-500">No projects found in this category.</p>';
        return;
    }

    projects.forEach(project => {
        // Ekstrak nama skills dari hasil join nested object Supabase
        const skillTags = project.project_skills
            .map(ps => ps.skills ? ps.skills.name : null)
            .filter(name => name !== null);

        // Buat elemen tag HTML kecil-kecil untuk setiap skill
        const tagsHTML = skillTags
            .map(skillName => `<span class="skill-tag">${skillName}</span>`)
            .join('');

        // Wrapper kartu menggunakan kelas 'project-card' agar styling dari style.css aktif
        const card = `
            <div class="project-card">
                <div style="width: 100%; height: 200px; overflow: hidden; border-bottom: 1px solid var(--border-color);">
                    <img src="${project.image_url || 'https://via.placeholder.com/400x200'}" 
                         alt="${project.title}" 
                         style="width: 100%; height: 100%; object-fit: cover; display: block;"
                         onclick="openModal('${project.image_url}')">
                </div>
                
                <div style="padding: 24px; display: flex; flex-direction: column; flex-grow: 1;">
                    <span style="text-xs; font-weight: bold; color: var(--accent-blue); text-transform: uppercase; tracking-widest; font-size: 0.75rem; margin-bottom: 6px; display: block;">
                        ${project.category}
                    </span>
                    <h3 style="font-size: 1.25rem; font-weight: 800; color: var(--text-main); line-height: 1.3;">
                        ${project.title}
                    </h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 10px; flex-grow: 1;">
                        ${project.description}
                    </p>
                    
                    <div class="skills-tags" style="margin-top: 16px; gap: 8px;">
                        ${tagsHTML || '<span class="skill-tag" style="color: var(--text-muted); italic">No tech tag</span>'}
                    </div>

                    <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; items-center;">
                        <a href="${project.link || '#'}" target="_blank" style="text-decoration: none; font-size: 0.9rem; font-weight: 600; color: var(--accent-blue); transition: color 0.3s;">
                            Launch Project &rarr;
                        </a>
                    </div>
                </div>
            </div>
        `;
        grid.innerHTML += card;
    });
}

// Jalankan fungsi saat pertama kali halaman dibuka
fetchProjects();

// FUNGSI UNTUK MENGAMBIL DATA SKILLS DARI DATABASE
async function fetchSkills() {
    const container = document.getElementById('skills-container');
    
    // Tarik data nama dan kategori dari tabel 'skills'
    const { data: skills, error } = await supabaseClient
        .from('skills')
        .select('name, category');

    if (error) {
        console.error('Error fetching skills:', error);
        return; // Jika error, biarkan placeholder HTML tetap tampil sebagai backup
    }

    // Jika data berhasil diambil dan tidak kosong, render ke HTML
    if (skills && skills.length > 0) {
        container.innerHTML = ''; // Kosongkan placeholder bawaan HTML

        skills.forEach(skill => {
            // Tentukan class warna border/teks berdasarkan kategorinya
            const categoryClass = skill.category === 'Creative' ? 'text-creative' : 'text-tech';
            
            const span = `<span class="skill-tag ${categoryClass}">${skill.name}</span>`;
            container.innerHTML += span;
        });
    }
}

// Panggil fungsinya agar berjalan otomatis saat web dibuka
fetchSkills();

// FUNGSI UNTUK MENGAMBIL DATA SERTIFIKAT DARI DATABASE
async function fetchCertifications() {
    const certsGrid = document.getElementById('certs-grid');
    certsGrid.innerHTML = '<p class="text-center col-span-full text-gray-400">Loading credentials...</p>';

    // Urutkan berdasarkan tanggal penerbitan terbaru (descending)
    const { data: certs, error } = await supabaseClient
        .from('certifications')
        .select('*')
        .order('issue_date', { ascending: false });

    if (error) {
        console.error('Error fetching certifications:', error);
        certsGrid.innerHTML = '<p class="text-red-500 text-center col-span-full">Failed to load credentials.</p>';
        return;
    }

    if (!certs || certs.length === 0) {
        certsGrid.innerHTML = '<p class="text-gray-500 text-center col-span-full">No certifications added yet.</p>';
        return;
    }

    certsGrid.innerHTML = ''; // Kosongkan container

    certs.forEach(cert => {
        // Format tanggal agar lebih mudah dibaca (Contoh: May 2024)
        const options = { year: 'numeric', month: 'short' };
        const issueDate = new Date(cert.issue_date).toLocaleDateString('en-US', options);
        
        // Cek apakah ada tanggal kadaluwarsa
        const expiryText = cert.expiry_date 
            ? ` · Expires ${new Date(cert.expiry_date).toLocaleDateString('en-US', options)}` 
            : ' · No Expiration Date';

        const certCard = `
            <div class="bg-gray-800 p-6 rounded-xl border border-gray-700 hover:border-blue-500 transition-all shadow-md">
                <div class="flex flex-col justify-between h-full">
                    <div>
                        <span class="text-xs font-mono text-cyan-400 tracking-wider block mb-2">OFFICIAL CREDENTIAL</span>
                        <h3 class="text-lg font-bold text-white">${cert.name}</h3>
                        <p class="text-gray-300 text-sm mt-1 font-semibold">${cert.issuer}</p>
                        <p class="text-gray-500 text-xs mt-1 font-mono">${issueDate}${expiryText}</p>
                        ${cert.description ? `<p class="text-gray-400 text-xs mt-3 italic line-clamp-3">${cert.description}</p>` : ''}
                    </div>
                    
                    <div class="mt-6 pt-4 border-t border-gray-700/50 flex flex-col gap-2">
                        ${cert.credential_id ? `<p class="text-xs font-mono text-gray-500">ID: ${cert.credential_id}</p>` : ''}
                        ${cert.credential_url ? `
                            <a href="${cert.credential_url}" target="_blank" class="text-xs font-bold text-blue-400 hover:underline inline-flex items-center gap-1 mt-1">
                                Show Credential &rarr;
                            </a>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        certsGrid.innerHTML += certCard;
    });
}

// Panggil fungsinya agar berjalan otomatis saat halaman dibuka bersama fungsi lainnya
fetchCertifications();

// FUNGSI UNTUK MEMBUKA MODAL POP-UP GAMBAR FULL
function openModal(imageUrl) {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-img');
    
    modalImg.src = imageUrl;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Kunci scroll layar utama saat modal terbuka
}

// FUNGSI UNTUK MENUTUP MODAL POP-UP
function closeModal() {
    const modal = document.getElementById('image-modal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto'; // Aktifkan kembali scroll layar utama
}
// =========================================================
// 🌐 KONFIGURASI DATABASE ASIA TENGGARA (SINGAPORE)
// =========================================================
const firebaseConfig = {
    databaseURL: "https://fotohub-tugas-default-rtdb.firebaseio.com/"
};

// Inisialisasi Firebase Core & Realtime Database
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Global State Penampung Sesi Aktif Sementara
let currentSession = {
    username: "",
    isFotografer: false,
    registeredId: ""
};

// Objek Lokal Penyimpan List Jalur Cepat dari Cloud
let cloudFotograferList = {};

// Sinkronisasi Data Real-Time Otomatis dari Cloud Database Firebase
database.ref('fotografer').on('value', (snapshot) => {
    const data = snapshot.val();
    if (data) {
        cloudFotograferList = data;
        renderDaftarFotografer(); 
    } else {
        const container = document.getElementById('container-daftar-fotografer');
        if (container) container.innerHTML = `<p style='color:white; text-align:center;'>Belum ada fotografer yang terdaftar.</p>`;
    }
});

// Fungsi Navigasi Halaman SPA
function navigateTo(screenId) {
    const screens = document.querySelectorAll('.screen');
    screens.forEach(screen => screen.classList.remove('active'));

    const target = document.getElementById(screenId);
    if (target) {
        target.classList.add('active');
        target.scrollTop = 0; 
    }
}

// SISTEM VALIDASI FORM LOGIN
function validateLoginForm() {
    const emailInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value.trim();
    const loginBtn = document.getElementById('btn-login');

    const isEmailValid = emailInput.endsWith('@gmail.com') && emailInput.length > 10;
    const isPasswordValid = passwordInput.length > 0;

    if (isEmailValid && isPasswordValid) {
        loginBtn.disabled = false;
        loginBtn.style.opacity = "1";
        loginBtn.style.cursor = "pointer";
    } else {
        loginBtn.disabled = true;
        loginBtn.style.opacity = "0.5";
        loginBtn.style.cursor = "not-allowed";
    }
}

// LIHAT/SEMBUNYIKAN PASSWORD
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('login-password');
    const toggleIcon = document.getElementById('toggle-password');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.classList.remove('fa-eye');
        toggleIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleIcon.classList.remove('fa-eye-slash');
        toggleIcon.classList.add('fa-eye');
    }
}

// Aksi Masuk Sesi
function loginAction() {
    const inputUser = document.getElementById('login-username').value;
    currentSession.username = inputUser.trim() !== "" ? inputUser : "Tamu";
    navigateTo('foto-1'); 
}

// TOGGLE INPUT SKILL LAINNYA
function toggleInputLainnya() {
    const chkLainnya = document.getElementById('chk-lainnya');
    const boxInputLainnya = document.getElementById('box-input-lainnya');
    const inputSkillLainnya = document.getElementById('input-skill-lainnya');

    if (chkLainnya.checked) {
        boxInputLainnya.style.display = "block";
        inputSkillLainnya.focus();
    } else {
        boxInputLainnya.style.display = "none";
        inputSkillLainnya.value = ""; 
    }
}

// =========================================================
// 🔥 CORE ENGINE: MERUBAH GAMBAR JADI TEKS & SIMPAN KE CLOUD
// =========================================================
function submitFotograferRegister() {
    const nama = document.getElementById('reg-nama').value.trim();
    const domisili = document.getElementById('reg-domisili').value.trim();
    const umur = document.getElementById('reg-umur').value.trim();
    const instagram = document.getElementById('reg-instagram').value.trim();
    const whatsapp = document.getElementById('reg-whatsapp').value.trim();
    const gear = document.getElementById('reg-gear').value.trim();
    const apps = document.getElementById('reg-apps').value.trim();
    const fileFoto = document.getElementById('reg-file-foto').files[0];
    const btnSubmit = document.getElementById('btn-submit-register');

    if (!nama || !domisili || !whatsapp || !gear || !apps || !fileFoto) {
        alert("Mohon isi semua bidang wajib (*) dan lampirkan sebuah file gambar!");
        return;
    }

    // Kunci tombol agar tidak diklik berkali-kali
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Memproses Karya & Menyimpan...`;

    // Pengumpulan Tag Keahlian
    let listSkills = [];
    const checkboxes = document.querySelectorAll('.skill-checkbox');
    checkboxes.forEach(cb => { if (cb.checked) listSkills.push(cb.value); });

    const chkLainnya = document.getElementById('chk-lainnya');
    const inputSkillLainnya = document.getElementById('input-skill-lainnya').value.trim();
    if (chkLainnya.checked && inputSkillLainnya !== "") {
        const custom = inputSkillLainnya.split(',').map(item => item.trim());
        custom.forEach(s => { if(s !== "") listSkills.push(s); });
    }
    if (listSkills.length === 0) listSkills.push("General Photographer");

    // Engine FileReader: Mengonversi file gambar asli menjadi teks Base64 string
    const reader = new FileReader();
    reader.readAsDataURL(fileFoto);
    
    reader.onload = function () {
        const base64ImageText = reader.result; // Teks representasi gambar siap dikirim

        // Ambil kunci referensi unik baru di database Firebase
        const newFotograferRef = database.ref('fotografer').push();
        const generatedId = newFotograferRef.key;

        const dataPayload = {
            id: generatedId,
            namaLengkap: nama,
            domisili: domisili,
            umur: umur,
            instagram: instagram || "-",
            whatsapp: whatsapp,
            gear: gear,
            apps: apps,
            skills: listSkills,
            fotoUrl: base64ImageText // Disimpan sebagai string teks murni di Realtime DB!
        };

        newFotograferRef.set(dataPayload).then(() => {
            // Setup dashboard internal sesi sukses
            currentSession.isFotografer = true;
            currentSession.registeredId = generatedId;
            document.getElementById('dash-user-name').textContent = nama;

            alert("Selamat! Profil & Karya Foto Anda sukses tersimpan di Firebase Realtime Cloud.");
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `<i class="fas fa-cloud-upload-alt"></i> Simpan Profil & Karya Ke Cloud`;
            navigateTo('foto-6'); // Masuk ke dashboard sukses
        }).catch((error) => {
            console.error("Firebase Error:", error);
            alert("Gagal mengunggah data ke database cloud.");
            btnSubmit.disabled = false;
        });
    };

    reader.onerror = function (error) {
        console.error("FileReader Error:", error);
        alert("Gagal memproses file gambar. Pastikan ukuran file gambar tidak terlalu raksasa.");
        btnSubmit.disabled = false;
    };
}

// =========================================================
// 🔄 RENDERING OUTPUT DATA DARI DATABASE ONLINE (FOTO 2)
// =========================================================
function renderDaftarFotografer() {
    const container = document.getElementById('container-daftar-fotografer');
    if (!container) return;
    container.innerHTML = ""; 

    Object.keys(cloudFotograferList).forEach((key) => {
        const f = cloudFotograferList[key];
        
        const card = document.createElement('div');
        card.className = "photo-card";
        card.setAttribute('onclick', `bukaDetailProfilFotografer('${f.id}')`);

        card.innerHTML = `
            <div class="card-header-flex">
                <img src="${f.fotoUrl}" class="card-avatar" alt="User Avatar">
                <div class="card-user-info">
                    <h3>${f.namaLengkap}</h3>
                    <p><i class="fas fa-briefcase"></i> ${f.skills.join(' . ')}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${f.domisili}</p>
                    <p class="star-rating" style="color: #f1c40f;">⭐ 5.0 (Rating Valid)</p>
                </div>
            </div>
            <div class="card-gallery">
                <img src="${f.fotoUrl}">
                <img src="https://images.unsplash.com/photo-1519741497674-611481863552?w=300" style="opacity: 0.3; filter: grayscale(100%);">
                <img src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=300" style="opacity: 0.3; filter: grayscale(100%);">
            </div>
        `;
        container.appendChild(card);
    });
}

// =========================================================
// 🔍 INJECT DATA DETAIL PROFIL SECARA DINAMIS (FOTO 3)
// =========================================================
function bukaDetailProfilFotografer(id) {
    const f = cloudFotograferList[id];
    if (!f) return;

    document.getElementById('detail-avatar').src = f.fotoUrl;
    document.getElementById('detail-nama').textContent = f.namaLengkap;
    document.getElementById('detail-domisili').textContent = f.domisili;
    
    // Engine API WhatsApp Otomatis
    document.getElementById('btn-wa-link').onclick = function() {
        window.open(`https://wa.me/${f.whatsapp}?text=Halo%20${encodeURIComponent(f.namaLengkap)},%20saya%20melihat%20portofolio%20Anda%20di%20FotoHub%20dan%20tertarik%20bekerja%20sama.`, '_blank');
    };

    // Rendering Tag Keahlian
    const tagsContainer = document.getElementById('detail-tags');
    tagsContainer.innerHTML = "";
    f.skills.forEach(s => {
        const tag = document.createElement('span');
        tag.className = "tag";
        tag.textContent = s;
        tagsContainer.appendChild(tag);
    });

    // Panel Informasi Kompetensi Teknis
    document.getElementById('prof-kategori').innerHTML = `<strong>Kategori Jasa:</strong> ${f.skills.join(', ')}`;
    document.getElementById('prof-gear').innerHTML = `<strong>Gear / Peralatan:</strong> ${f.gear}`;
    document.getElementById('prof-apps').innerHTML = `<strong>Software Workflow:</strong> ${f.apps}`;

    // Menampilkan Teks Base64 Kembali Menjadi Gambar Utama di Galeri Detail
    const galleryContainer = document.getElementById('detail-portfolio-gallery');
    galleryContainer.innerHTML = `<img src="${f.fotoUrl}" style="grid-column: span 2; width: 100%; height: auto; max-height: 450px; object-fit: cover; border-radius: 16px;">`;

    navigateTo('foto-3'); 
}

// Proteksi Hak Akses Ke Halaman Dashboard Manajemen Jasa
function checkDashboardAccess() {
    if (currentSession.isFotografer) {
        navigateTo('foto-6');
    } else {
        showToastAlert();
        setTimeout(() => { navigateTo('foto-5'); }, 2500); 
    }
}

// Toast Notifikasi Box Engine
function showToastAlert() {
    const toast = document.getElementById('toast-alert');
    toast.classList.add('show');
    setTimeout(() => { toast.classList.remove('show'); }, 2500);
}
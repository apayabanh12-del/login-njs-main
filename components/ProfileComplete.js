import { useState, useEffect } from "react";

const API_URL = "http://localhost/Login-njs-main-dito/api.php";

export default function ProfileComplete({ setMessage }) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // State Utama Profil Lengkap
  const [profile, setProfile] = useState({
    full_name: "", bio: "", gender: "Laki-laki", birth_date: "",
    phone: "", location: "", instagram_url: "", linkedin_url: "",
    alamat_lengkap: "", avatar: "default-avatar.png"
  });

  // State Form Edit Sementara
  const [form, setForm] = useState({ ...profile });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Ambil data profil dari backend saat halaman dimuat
  useEffect(() => {
    // PERBAIKAN: Ditambahkan opsi credentials agar session id akun tidak hilang
    fetch(`${API_URL}?action=get_profile`, {
      credentials: "include"
    })
      .then(res => res.json())
      .then(res => {
        if (res.success && res.data) {
          // Pastikan gender yang null/empty diset ke default "Laki-laki" agar sinkron
          const cleanData = {
            ...res.data,
            gender: res.data.gender || "Laki-laki"
          };
          setProfile(cleanData);
          setForm(cleanData);
        }
      });
  }, []);

  // Handler saat memilih file foto baru
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file)); // Buat preview instan di browser
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);

    // KARENA ADA FILE/GAMBAR, WAJIB PAKAI FORMDATA (Bukan JSON)
    const formData = new FormData();
    formData.append("action", "update_profile");
    formData.append("full_name", form.full_name || "");
    formData.append("bio", form.bio || "");
    // PENGAMAN KRITIKAL: Jika form.gender kosong/null, paksa kirim "Laki-laki" agar lolos validasi database
    formData.append("gender", form.gender || "Laki-laki");
    formData.append("birth_date", form.birth_date || "");
    formData.append("phone", form.phone || "");
    formData.append("location", form.location || "");
    formData.append("instagram_url", form.instagram_url || "");
    formData.append("linkedin_url", form.linkedin_url || "");
    formData.append("alamat_lengkap", form.alamat_lengkap || "");
    formData.append("current_avatar", profile.avatar || "default-avatar.png");
    
    if (selectedFile) {
      formData.append("avatar", selectedFile);
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: formData, // Langsung kirim objek formData
        credentials: "include" // Memastikan session id akun terkirim saat update data
      });
      
      const result = await res.json();
      setLoading(false);

      if (result.success) {
        setProfile({ ...form, avatar: result.avatar || profile.avatar });
        setIsEditing(false);
        
        // PENGGANTI POP-UP ALERT JADUL
        if (setMessage) {
          setMessage({ type: "success", text: "Profil lengkap berhasil disimpan! ✨" });
          setTimeout(() => setMessage(null), 3000);
        }
      } else {
        if (setMessage) {
          setMessage({ type: "error", text: result.error || "Gagal menyimpan profil" });
          setTimeout(() => setMessage(null), 3000);
        }
      }
    } catch (err) {
      setLoading(false);
      if (setMessage) {
        setMessage({ type: "error", text: "Terjadi kesalahan koneksi server." });
        setTimeout(() => setMessage(null), 3000);
      }
    }
  };

  return (
    <div className="profile-card">
      
      {/* BAGIAN ATAS: FOTO PROFIL */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <img 
          src={previewUrl || (profile.avatar && profile.avatar !== 'default-avatar.png' ? `http://localhost/Login-njs/uploads/${profile.avatar}` : "https://liara.run")} 
          alt="Avatar" 
          onError={(e) => {
            e.target.onerror = null; // Mencegah looping abadi
            e.target.src = "https://liara.run"; // Alternatif gambar default gratisan yang aman
          }}
        />

        {isEditing && (
          <div style={{ marginTop: '12px' }}>
            <input 
              type="file" 
              id="avatar-upload"
              accept="image/*" 
              onChange={handleFileChange} 
              style={{ display: 'none' }} 
            />
            <label htmlFor="avatar-upload" className="btn-upload-avatar">
              Ganti Foto Profil 📸
            </label>
          </div>
        )}
      </div>

      {isEditing ? (
        /* ================= MODE EDIT FORM LENGKAP ================= */
        <form onSubmit={handleSave}>
          <input type="text" placeholder="Nama Lengkap" value={form.full_name || ""} onChange={e => setForm({...form, full_name: e.target.value})} required />
          <textarea placeholder="Tulis bio singkat kamu..." value={form.bio || ""} onChange={e => setForm({...form, bio: e.target.value})} rows={3} />
          
          <select value={form.gender || "Laki-laki"} onChange={e => setForm({...form, gender: e.target.value})}>
            <option value="Laki-laki">Laki-laki</option>
            <option value="Perempuan">Perempuan</option>
            <option value="Lainnya">Lainnya</option>
          </select>

          <input type="date" value={form.birth_date || ""} onChange={e => setForm({...form, birth_date: e.target.value})} />
          <input type="tel" placeholder="Nomor Telepon (WhatsApp)" value={form.phone || ""} onChange={e => setForm({...form, phone: e.target.value})} />
          <input type="text" placeholder="Lokasi (Kota, Negara)" value={form.location || ""} onChange={e => setForm({...form, location: e.target.value})} />
          
          {/* INPUT ALAMAT LENGKAP BARU */}
          <textarea placeholder="Alamat Lengkap Rumah (Jalan, RT/RW, Kecamatan)" value={form.alamat_lengkap || ""} onChange={e => setForm({...form, alamat_lengkap: e.target.value})} rows={2} />
          
          <input type="url" placeholder="Link Instagram (https://...)" value={form.instagram_url || ""} onChange={e => setForm({...form, instagram_url: e.target.value})} />
          <input type="url" placeholder="Link LinkedIn (https://...)" value={form.linkedin_url || ""} onChange={e => setForm({...form, linkedin_url: e.target.value})} />
          
          <div style={{ display: 'flex' }}>
            <button type="submit" disabled={loading}>{loading ? "Menyimpan..." : "Simpan Profil"}</button>
            <button type="button" style={{ background: '#ef4444' }} onClick={() => { setIsEditing(false); setPreviewUrl(null); }}>Batal</button>
          </div>
        </form>
      ) : (
        /* ================= MODE TAMPILAN PROFIL SOSMED ================= */
        <div>
          <h3 style={{ textTransform: 'uppercase', textAlign: 'center', margin: '0' }}>{profile.full_name || "Belum Mengatur Nama"}</h3>
          <p style={{ fontStyle: 'italic', textAlign: 'center', color: '#666' }}>"{profile.bio || "No bio yet."}"</p>
          <hr />
          <div><strong>Gender:</strong> {profile.gender}</div>
          <div><strong>Tanggal Lahir:</strong> {profile.birth_date || "-"}</div>
          <div><strong>No. Telp:</strong> {profile.phone || "-"}</div>
          <div><strong>Lokasi:</strong> {profile.location || "-"}</div>
          <div><strong>Alamat:</strong> {profile.alamat_lengkap || "-"}</div>
          <div style={{ marginTop: '8px', display: 'flex', gap: '15px' }}>
            {profile.instagram_url && <a href={profile.instagram_url} target="_blank" style={{ color: '#e1306c' }}>Instagram 📸</a>}
            {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" style={{ color: '#0077b5' }}>LinkedIn 💼</a>}
          </div>
          <button type="button" onClick={() => { setForm({...profile}); setIsEditing(true); }}>Edit Profil Lengkap</button>
        </div>
      )}
    </div>
  );
}

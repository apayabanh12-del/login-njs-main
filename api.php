<?php
// api.php — koneksi database + proses login/register/logout, jawabnya JSON (buat React/Next.js fetch())
session_start();
header("Content-Type: application/json");

// ====== CORS: izinin request dari Next.js (localhost:3000) ======
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS, GET");
header("Access-Control-Allow-Headers: Content-Type");

// browser suka ngirim OPTIONS dulu buat "preflight check" sebelum POST beneran
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ====== KONEKSI DATABASE ======
$host = "localhost";
$dbUser = "root";   // default Laragon
$dbPass = "";        // default Laragon kosong
$dbName = "database_login";

$conn = mysqli_connect($host, $dbUser, $dbPass, $dbName);
if (!$conn) {
    echo json_encode(["success" => false, "error" => "Koneksi database gagal: " . mysqli_connect_error()]);
    exit;
}

// ====== BACA REQUEST DARI REACT (Mendukung JSON, FormData, dan URL GET) ======
$data = json_decode(file_get_contents("php://input"), true);

// Gabungkan pengecekan action: dari JSON, dari POST FormData, atau dari URL GET
$action = $data['action'] ?? $_POST['action'] ?? $_GET['action'] ?? '';

// PERBAIKAN: Ambil user_id murni dari session login akun yang aktif (tidak dikunci ke angka 1 lagi)
$user_id = $_SESSION['user_id'] ?? null; 

// Proteksi keamanan: Jika belum login tapi coba akses profil, langsung stop
if (!$user_id && ($action === 'get_profile' || $action === 'update_profile')) {
    echo json_encode(["success" => false, "error" => "Sesi login habis atau tidak valid. Silakan login kembali."]);
    exit;
}


// ====== REGISTER ======
if ($action === 'register') {
    $username = trim($data['username'] ?? '');
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';

    if ($username === '' || $email === '' || $password === '') {
        echo json_encode(["success" => false, "error" => "Semua field wajib diisi"]);
        exit;
    }

    $check = mysqli_prepare($conn, "SELECT id FROM users WHERE username = ? OR email = ?");
    mysqli_stmt_bind_param($check, "ss", $username, $email);
    mysqli_stmt_execute($check);
    mysqli_stmt_store_result($check);

    if (mysqli_stmt_num_rows($check) > 0) {
        echo json_encode(["success" => false, "error" => "Username atau email sudah dipakai"]);
        exit;
    }
    mysqli_stmt_close($check);

    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $stmt = mysqli_prepare($conn, "INSERT INTO users (username, email, password) VALUES (?, ?, ?)");
    mysqli_stmt_bind_param($stmt, "sss", $username, $email, $hashedPassword);

    if (mysqli_stmt_execute($stmt)) {
        $_SESSION['user_id'] = mysqli_insert_id($conn);
        $_SESSION['username'] = $username;
        echo json_encode(["success" => true, "username" => $username]);
    } else {
        echo json_encode(["success" => false, "error" => "Gagal daftar, coba lagi"]);
    }
    mysqli_stmt_close($stmt);
    exit;
}

// ====== LOGIN ======
if ($action === 'login') {
    $identifier = trim($data['identifier'] ?? '');
    $password = $data['password'] ?? '';

    $stmt = mysqli_prepare($conn, "SELECT id, username, password FROM users WHERE username = ? OR email = ?");
    mysqli_stmt_bind_param($stmt, "ss", $identifier, $identifier);
    mysqli_stmt_execute($stmt);
    $result = mysqli_stmt_get_result($stmt);
    $user = mysqli_fetch_assoc($result);
    mysqli_stmt_close($stmt);

    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['username'] = $user['username'];
        echo json_encode(["success" => true, "username" => $user['username']]);
    } else {
        echo json_encode(["success" => false, "error" => "Username/email atau password salah"]);
    }
    exit;
}

// ====== LOGOUT ======
if ($action === 'logout') {
    session_unset();
    session_destroy();
    echo json_encode(["success" => true]);
    exit;
}

// ====== GET PROFILE ======
if ($action === 'get_profile') {
    // Ambil data profil gabungan dari tabel users dan user_profiles
    $query = "SELECT u.email, p.* FROM users u LEFT JOIN user_profiles p ON u.id = p.user_id WHERE u.id = ?";
    $stmt = mysqli_prepare($conn, $query);
    mysqli_stmt_bind_param($stmt, "i", $user_id);
    mysqli_stmt_execute($stmt);
    $result = mysqli_stmt_get_result($stmt);
    $profile = mysqli_fetch_assoc($result);
    mysqli_stmt_close($stmt);
    
    // Kirim data ke Next.js. Kalau kosong, kirim objek kosong biar tidak error
    echo json_encode(["success" => true, "data" => $profile ?: (object)[]]);
    exit;
}

// ====== UPDATE PROFILE ======
if ($action === 'update_profile') {
    $full_name = $_POST['full_name'] ?? '';
    $bio = $_POST['bio'] ?? '';
    $gender = $_POST['gender'] ?? 'Laki-laki';
    
    // Pengaman jika isinya kosong atau string kosong
    if (empty($gender)) $gender = 'Laki-laki';

    // Pengaman kapitalisasi ENUM agar lolos validasi database
    if (strcasecmp($gender, 'laki-laki') == 0) $gender = 'Laki-laki';
    if (strcasecmp($gender, 'perempuan') == 0) $gender = 'Perempuan';
    if (strcasecmp($gender, 'lainnya') == 0) $gender = 'Lainnya';

    $birth_date = $_POST['birth_date'] ?? null;
    if (empty($birth_date) || $birth_date === '') $birth_date = null; // Set null jika date picker kosong

    $phone = $_POST['phone'] ?? '';
    $location = $_POST['location'] ?? '';
    $instagram = $_POST['instagram_url'] ?? '';
    $linkedin = $_POST['linkedin_url'] ?? '';
    $alamat_lengkap = $_POST['alamat_lengkap'] ?? '';
    
    $avatar_name = $_POST['current_avatar'] ?? 'default-avatar.png';

    // Proses Upload Foto Profil jika ada file yang dikirim
    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $file_tmp = $_FILES['avatar']['tmp_name'];
        $file_name = $_FILES['avatar']['name'];
        $ext = pathinfo($file_name, PATHINFO_EXTENSION);
        
        $avatar_name = "avatar_" . $user_id . "_" . time() . "." . $ext;
        $upload_dir = __DIR__ . "/uploads/";
        
        if (!is_dir($upload_dir)) mkdir($upload_dir, 0777, true);
        move_uploaded_file($file_tmp, $upload_dir . $avatar_name);
    }

    // 1. Cek apakah profil sudah ada atau belum
    $check_query = "SELECT id FROM user_profiles WHERE user_id = ?";
    $check_stmt = mysqli_prepare($conn, $check_query);
    mysqli_stmt_bind_param($check_stmt, "i", $user_id);
    mysqli_stmt_execute($check_stmt);
    mysqli_stmt_store_result($check_stmt);
    $exists = mysqli_stmt_num_rows($check_stmt) > 0;
    mysqli_stmt_close($check_stmt);
    
    if ($exists) {
        // 2. Jika sudah ada, lakukan UPDATE (Total 11 parameter: 10 string + 1 integer di akhir -> "ssssssssssi")
        $sql = "UPDATE user_profiles SET full_name=?, bio=?, gender=?, birth_date=?, phone=?, location=?, instagram_url=?, linkedin_url=?, avatar=?, alamat_lengkap=? WHERE user_id=?";
        $stmt = mysqli_prepare($conn, $sql);
        mysqli_stmt_bind_param($stmt, "ssssssssssi", $full_name, $bio, $gender, $birth_date, $phone, $location, $instagram, $linkedin, $avatar_name, $alamat_lengkap, $user_id);
        mysqli_stmt_execute($stmt);
        mysqli_stmt_close($stmt);
    } else {
        // 3. Jika belum ada, lakukan INSERT (Total 11 parameter: 1 integer + 10 string -> "issssssssss")
        $sql = "INSERT INTO user_profiles (user_id, full_name, bio, gender, birth_date, phone, location, instagram_url, linkedin_url, avatar, alamat_lengkap) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = mysqli_prepare($conn, $sql);
        mysqli_stmt_bind_param($stmt, "issssssssss", $user_id, $full_name, $bio, $gender, $birth_date, $phone, $location, $instagram, $linkedin, $avatar_name, $alamat_lengkap);
        mysqli_stmt_execute($stmt);
        mysqli_stmt_close($stmt);
    }

    echo json_encode(["success" => true, "message" => "Profil berhasil diperbarui!", "avatar" => $avatar_name]);
    exit;
}

// Fallback jika tidak ada action yang cocok
echo json_encode(["success" => false, "error" => "Action tidak dikenal"]);

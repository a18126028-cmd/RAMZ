let keranjang = {};

// Pindah kategori menu (Makanan Utama, Minuman, Dessert)
function bukaKategori(evt, namaKategori) {
    const semuaKategori = document.getElementsByClassName("menu-category");
    for (let i = 0; i < semuaKategori.length; i++) {
        semuaKategori[i].classList.remove("active");
    }

    const semuaTab = document.getElementsByClassName("tab-btn");
    for (let i = 0; i < semuaTab.length; i++) {
        semuaTab[i].classList.remove("active");
    }

    document.getElementById(namaKategori).classList.add("active");
    evt.currentTarget.classList.add("active");
}

// Tambah menu (+)
function pilihMenu(namaMenu, harga) {
    if (keranjang[namaMenu]) {
        keranjang[namaMenu].jumlah += 1;
    } else {
        keranjang[namaMenu] = {
            harga: harga,
            jumlah: 1
        };
    }
    perbaruiTampilanPesanan();
}

// Kurang menu (-)
function kurangMenu(namaMenu, harga) {
    if (keranjang[namaMenu]) {
        keranjang[namaMenu].jumlah -= 1;
        if (keranjang[namaMenu].jumlah <= 0) {
            delete keranjang[namaMenu];
        }
        perbaruiTampilanPesanan();
    }
}

// Update kolom input menu & total harga di formulir reservasi
function perbaruiTampilanPesanan() {
    const daftarItem = [];
    let totalHarga = 0;

    for (const [nama, detail] of Object.entries(keranjang)) {
        daftarItem.push(`${nama} (${detail.jumlah}x)`);
        totalHarga += detail.harga * detail.jumlah;
    }

    const menuInput = document.getElementById("menuInput");
    const totalPriceInput = document.getElementById("totalPriceInput");

    if (menuInput) {
        menuInput.value = daftarItem.join(", ");
    }
    if (totalPriceInput) {
        totalPriceInput.value = "Rp " + totalHarga.toLocaleString("id-ID");
    }
}

// Reset semua pesanan
function resetPesanan() {
    keranjang = {};
    perbaruiTampilanPesanan();
}

// Kirim pesanan ke WhatsApp cabang terpilih
async function handleReservation(event) {
    event.preventDefault();

    const branchData = document.getElementById("branchSelect").value.split("|");
    const waNumber = branchData[0];
    const branchName = branchData[1];

    const custName = document.getElementById("custName").value;
    const menuOrdered = document.getElementById("menuInput").value;
    const totalPrice = document.getElementById("totalPriceInput").value;
    const guestCount = document.getElementById("guestCount").value;
    const visitDate = document.getElementById("visitDate").value;
    const visitTime = document.getElementById("visitTime").value;
    const paymentMethod = document.getElementById("paymentMethod").value;
    const notes = document.getElementById("notes").value || "-";

    if (!menuOrdered) {
        alert("Silakan pilih minimal 1 menu dengan menekan tombol + pada gambar menu.");
        return;
    }

    // Buka tab WhatsApp langsung dari interaksi pengguna agar tidak diblokir setelah request server.
    const whatsappWindow = window.open("about:blank", "_blank");

    // Simpan pesanan di penyimpanan bersama agar pelanggan dan admin melihat data yang sama.
    const order = {
        id: `#NS-${Date.now()}`,
        nama: custName,
        cabang: branchName,
        menu: menuOrdered,
        total: totalPrice,
        tamu: guestCount,
        tanggal: visitDate,
        jam: visitTime,
        metode: paymentMethod,
        catatan: notes,
        status: "Diproses",
        dibuatPada: new Date().toISOString()
    };

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(order)
        });
        if (!response.ok) throw new Error(`Server menolak pesanan (${response.status}).`);
    } catch (error) {
        try {
            const localOrders = JSON.parse(localStorage.getItem("neosantaraOrders") || "[]");
            if (Array.isArray(localOrders)) {
                localOrders.unshift(order);
                localStorage.setItem("neosantaraOrders", JSON.stringify(localOrders));
            }
        } catch (storageError) {
            console.error("Gagal menyimpan pesanan lokal:", storageError);
        }
        alert("WhatsApp tetap akan dibuka, tetapi pesanan mungkin belum tercatat di dashboard admin. Silakan lanjutkan pengiriman melalui WhatsApp.");
        console.error("Gagal menyimpan pesanan:", error);
    }

    const pesan = [
        `Halo *${branchName}*, saya ingin melakukan pemesanan/reservasi:`,
        "",
        `*Nama:* ${custName}`,
        `*Menu Dipesan:* ${menuOrdered}`,
        `*Total Harga:* ${totalPrice}`,
        `*Jumlah Tamu:* ${guestCount} Orang`,
        `*Tanggal:* ${visitDate}`,
        `*Jam:* ${visitTime}`,
        `*Pembayaran:* ${paymentMethod}`,
        `*Catatan:* ${notes}`,
        "",
        "Terima kasih!"
    ].join("\n");

    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(pesan)}`;
    if (whatsappWindow) {
        whatsappWindow.location.href = waUrl;
    } else {
        window.location.href = waUrl;
    }
}

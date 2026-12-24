// 原创词库：高频日常 + 工程工作场景。例句均为原创，不复制任何教材/应用内容。
export interface Word { id:string; idn:string; zh:string; emoji:string; scene:string; example:string; exampleZh:string; place:string }
export interface Sentence { id:string; idn:string; zh:string; scene:string; reply:string; replyZh:string }
const S:Record<string,string>={sapaan:'问候日常',kantor:'办公室',proyek:'工地现场',asrama:'宿舍食堂',jalan:'出行交通',waktu:'时间数字'};
export const sceneName=(k:string)=>S[k]||k;
const place:Record<string,string>={sapaan:'项目部门口',kantor:'你的办公桌',proyek:'工地大门内',asrama:'食堂窗口',jalan:'园区班车站',waktu:'办公室墙上的钟'};
type T=[string,string,string,string,string];
const raw:Record<string,T[]>={sapaan:[
['halo','你好','👋','Halo, apa kabar?','你好，你好吗？'],['selamat pagi','早上好','🌅','Selamat pagi, Pak.','早上好，先生。'],
['terima kasih','谢谢','🙏','Terima kasih banyak.','非常感谢。'],['sama-sama','不客气','😊','Sama-sama, tidak apa-apa.','不客气，没关系。'],
['maaf','对不起/抱歉','🙇','Maaf, saya terlambat.','抱歉，我迟到了。'],['permisi','借过/打扰一下','🚶','Permisi, saya mau lewat.','借过，我想过去。'],
['apa kabar','你好吗','💬','Apa kabar hari ini?','今天怎么样？'],['baik','好/好的','👍','Saya baik, terima kasih.','我很好，谢谢。'],
['nama','名字','🏷️','Nama saya Wang.','我叫王。'],['saya','我','🧑','Saya dari Tiongkok.','我来自中国。'],
['anda','您/你','🫵','Anda dari mana?','您从哪里来？'],['dia','他/她','👤','Dia teman saya.','他是我的朋友。'],
['kami','我们（不含对方）','👥','Kami bekerja di sini.','我们在这里工作。'],['kita','我们（含对方）','🤝','Kita mulai sekarang.','我们现在开始。'],
['mereka','他们','👨‍👩‍👧','Mereka sudah datang.','他们已经来了。'],['tolong','请/帮忙','🆘','Tolong bantu saya.','请帮帮我。'],
['silakan','请（邀请）','👐','Silakan duduk.','请坐。'],['sampai jumpa','再见','👋','Sampai jumpa besok.','明天见。'],
['ya','是/对','✅','Ya, benar.','对，没错。'],['tidak','不/没有','❌','Tidak, terima kasih.','不用了，谢谢。']],
kantor:[
['kantor','办公室','🏢','Kantor saya di lantai dua.','我的办公室在二楼。'],['dokumen','文件','📄','Dokumen ini sudah lengkap.','这份文件已经齐全。'],
['laporan','报告','📊','Laporan harian sudah dikirim.','日报已经发了。'],['rapat','会议','🧑‍🤝‍🧑','Rapat mulai jam sembilan.','会议九点开始。'],
['tanda tangan','签名','✍️','Tolong tanda tangan di sini.','请在这里签名。'],['setuju','同意/批准','✔️','Atasan sudah setuju.','领导已经批准了。'],
['periksa','检查','🔍','Saya periksa dulu.','我先检查一下。'],['kirim','发送','📤','Kirim lewat email ya.','通过邮件发吧。'],
['terima','收到/接收','📥','Saya sudah terima filenya.','我已经收到文件了。'],['arsip','档案/归档','🗄️','Arsip disimpan di lemari.','档案存在柜子里。'],
['jadwal','日程/计划','🗓️','Jadwal besok sangat padat.','明天的日程很满。'],['selesai','完成','🏁','Pekerjaan ini sudah selesai.','这项工作已经完成了。'],
['belum','还没有','⏳','Belum selesai, tunggu sebentar.','还没完成，等一下。'],['sudah','已经','☑️','Sudah saya kirim kemarin.','我昨天已经发了。'],
['penting','重要','⭐','Ini sangat penting.','这非常重要。'],['masalah','问题','⚠️','Ada masalah di lapangan.','现场有问题。'],
['solusi','解决办法','💡','Kita cari solusinya bersama.','我们一起找解决办法。'],['catatan','记录/笔记','📝','Catatan ini untuk rapat.','这份记录是开会用的。'],
['komputer','电脑','💻','Komputer saya lambat hari ini.','我的电脑今天很慢。'],['internet','网络','🌐','Internet di kantor putus.','办公室网络断了。']],
proyek:[
['proyek','项目/工程','🏗️','Proyek ini besar sekali.','这个项目很大。'],['lapangan','现场/场地','🚧','Saya pergi ke lapangan.','我去现场。'],
['bangunan','建筑/楼栋','🏢','Bangunan ini tiga lantai.','这栋楼三层。'],['beton','混凝土','🧱','Beton dicor hari ini.','今天浇筑混凝土。'],
['besi','钢筋/铁','🔩','Besi sudah dipasang.','钢筋已经安装了。'],['gambar','图纸','📐','Gambar kerja ada di meja.','施工图在桌上。'],
['ukuran','尺寸','📏','Ukuran ini tidak sesuai gambar.','这个尺寸和图纸不符。'],['kualitas','质量','🎯','Kualitas harus dijaga.','必须保证质量。'],
['aman','安全','🦺','Pakai helm supaya aman.','戴安全帽才安全。'],['helm','安全帽','⛑️','Helm wajib di area proyek.','项目区域必须戴安全帽。'],
['pekerja','工人','👷','Pekerja mulai jam tujuh.','工人七点开始。'],['mandor','工头/班组长','🧢','Mandor sedang di lokasi.','工头在现场。'],
['material','材料','📦','Material datang besok pagi.','材料明早到。'],['alat','工具/设备','🛠️','Alat ini rusak.','这个工具坏了。'],
['rusak','损坏','💥','Pipa ini rusak.','这根管子坏了。'],['perbaiki','修理','🔧','Tolong perbaiki hari ini.','请今天修好。'],
['pasang','安装','🔨','Pasang pintu dulu.','先装门。'],['bongkar','拆除','⛏️','Bongkar perancah besok.','明天拆脚手架。'],
['lantai','楼层/地面','🪜','Lantai tiga sudah dicor.','三层已经浇筑了。'],['pintu','门','🚪','Pintu ini tidak bisa ditutup.','这扇门关不上。']],
asrama:[
['makan','吃','🍚','Saya mau makan siang.','我想吃午饭。'],['minum','喝','🥤','Minum air yang cukup.','喝足够的水。'],
['air','水','💧','Air minum ada di dapur.','饮用水在厨房。'],['nasi','米饭','🍚','Nasi ini masih panas.','这米饭还热着。'],
['ayam','鸡肉','🍗','Saya suka ayam goreng.','我喜欢炸鸡。'],['pedas','辣','🌶️','Makanan ini terlalu pedas.','这菜太辣了。'],
['enak','好吃','😋','Masakan ini enak sekali.','这菜很好吃。'],['kamar','房间','🛏️','Kamar saya nomor dua belas.','我的房间是12号。'],
['tidur','睡觉','😴','Saya tidur jam sebelas.','我十一点睡觉。'],['mandi','洗澡','🚿','Saya mandi dulu ya.','我先洗个澡。'],
['panas','热','🥵','Hari ini panas sekali.','今天非常热。'],['dingin','冷/凉','🧊','Air ini dingin.','这水很凉。'],
['bersih','干净','✨','Kamar ini bersih.','这房间很干净。'],['kotor','脏','🧹','Lantai ini kotor.','这地面很脏。'],
['beli','买','🛒','Saya mau beli sabun.','我想买肥皂。']],
jalan:[
['pergi','去','🚶‍♂️','Saya pergi ke kantor.','我去办公室。'],['datang','来/到达','📍','Dia datang jam delapan.','他八点来。'],
['pulang','回家/回去','🏠','Saya pulang minggu depan.','我下周回家。'],['jalan','路/走','🛣️','Jalan ini rusak.','这条路坏了。'],
['mobil','汽车','🚗','Mobil kantor sudah siap.','公司的车准备好了。'],['motor','摩托车','🏍️','Motor ini milik siapa?','这辆摩托是谁的？'],
['jauh','远','🧭','Tempatnya jauh dari sini.','那地方离这里很远。'],['dekat','近','📌','Warungnya dekat kantor.','小店离办公室很近。'],
['kiri','左','⬅️','Belok kiri di depan.','在前面左转。'],['kanan','右','➡️','Kantor di sebelah kanan.','办公室在右边。'],
['lurus','直行','⬆️','Jalan lurus saja.','一直直走就行。'],['berhenti','停','🛑','Berhenti di sini saja.','就停在这里吧。'],
['tunggu','等','⏱️','Tunggu saya sebentar.','等我一下。'],['cepat','快','⚡','Tolong lebih cepat.','请快一点。'],
['lambat','慢','🐢','Jangan terlalu lambat.','不要太慢。']],
waktu:[
['hari ini','今天','📅','Hari ini hari Senin.','今天是星期一。'],['besok','明天','🌤️','Besok kita rapat lagi.','明天我们再开会。'],
['kemarin','昨天','↩️','Kemarin saya di lapangan.','昨天我在现场。'],['sekarang','现在','🕐','Mulai sekarang ya.','现在开始吧。'],
['pagi','早上','🌄','Pagi ini cerah.','今天早上晴朗。'],['siang','中午/白天','☀️','Istirahat siang jam dua belas.','中午十二点休息。'],
['malam','晚上/夜','🌙','Selamat malam, sampai besok.','晚安，明天见。'],['jam','点钟/小时','🕘','Rapat jam sembilan pagi.','会议上午九点。'],
['satu','一','1️⃣','Satu dokumen lagi.','再来一份文件。'],['dua','二','2️⃣','Dua orang di lapangan.','现场有两个人。']]};
export const WORDS:Word[]=Object.entries(raw).flatMap(([scene,arr])=>arr.map((t,i)=>({id:`${scene}-${i+1}`,idn:t[0],zh:t[1],emoji:t[2],scene,example:t[3],exampleZh:t[4],place:`${place[scene]} · 第${i+1}个位置`})));
const sraw:[string,string,string,string,string][]=[
['Selamat pagi, apa kabar?','早上好，你好吗？','sapaan','Baik, terima kasih.','很好，谢谢。'],
['Nama saya Wang, saya dari Tiongkok.','我叫王，我来自中国。','sapaan','Senang bertemu dengan Anda.','很高兴认识您。'],
['Tolong bantu saya sebentar.','请帮我一下。','sapaan','Baik, ada apa?','好的，什么事？'],
['Maaf, saya belum paham.','抱歉，我还没听懂。','sapaan','Tidak apa-apa, saya ulangi.','没关系，我再说一遍。'],
['Bisa bicara lebih lambat?','能说慢一点吗？','sapaan','Bisa, dengarkan ya.','可以，你听好。'],
['Dokumen ini sudah lengkap?','这份文件齐全了吗？','kantor','Sudah lengkap, Pak.','已经齐全了。'],
['Tolong periksa laporan ini.','请检查这份报告。','kantor','Baik, saya periksa sekarang.','好的，我现在检查。'],
['Rapat mulai jam berapa?','会议几点开始？','kantor','Jam sembilan pagi.','上午九点。'],
['Saya sudah kirim lewat email.','我已经通过邮件发了。','kantor','Baik, saya terima.','好的，我收到了。'],
['Tolong tanda tangan di sini.','请在这里签名。','kantor','Di sebelah mana?','签在哪里？'],
['Pekerjaan ini kapan selesai?','这项工作什么时候完成？','kantor','Besok sore selesai.','明天下午完成。'],
['Ada masalah di lapangan.','现场有问题。','proyek','Masalah apa?','什么问题？'],
['Material datang besok pagi.','材料明早到。','proyek','Baik, kami siap.','好的，我们准备好。'],
['Pakai helm, ini area proyek.','戴上安全帽，这是项目区域。','proyek','Siap, Pak.','好的。'],
['Ukuran ini tidak sesuai gambar.','这个尺寸和图纸不符。','proyek','Kami perbaiki hari ini.','我们今天整改。'],
['Beton dicor jam berapa?','混凝土几点浇筑？','proyek','Jam dua siang.','下午两点。'],
['Alat ini rusak, tolong perbaiki.','这个工具坏了，请修一下。','proyek','Baik, saya panggil teknisi.','好的，我叫技术员。'],
['Pekerja mulai jam tujuh pagi.','工人早上七点开始。','proyek','Siap, terima kasih.','好的，谢谢。'],
['Saya mau makan siang dulu.','我先去吃午饭。','asrama','Silakan, hati-hati.','请便，小心点。'],
['Makanan ini terlalu pedas.','这菜太辣了。','asrama','Mau yang tidak pedas?','要不辣的吗？'],
['Air minum ada di mana?','饮用水在哪里？','asrama','Di dapur, sebelah kiri.','在厨房，左边。'],
['Kamar saya nomor dua belas.','我的房间是12号。','asrama','Baik, saya catat.','好的，我记下了。'],
['Hari ini panas sekali.','今天非常热。','asrama','Minum air yang cukup ya.','多喝点水。'],
['Saya pergi ke kantor sekarang.','我现在去办公室。','jalan','Hati-hati di jalan.','路上小心。'],
['Mobil kantor sudah siap?','公司的车准备好了吗？','jalan','Sudah siap di depan.','已经在前面准备好了。'],
['Belok kiri atau kanan?','左转还是右转？','jalan','Belok kanan, lalu lurus.','右转，然后直行。'],
['Tempatnya jauh dari sini?','那地方离这里远吗？','jalan','Tidak jauh, dekat saja.','不远，很近。'],
['Tunggu saya lima menit.','等我五分钟。','jalan','Baik, saya tunggu.','好的，我等你。'],
['Besok kita mulai jam tujuh.','明天我们七点开始。','waktu','Siap, sampai jumpa besok.','好的，明天见。'],
['Hari ini saya sangat sibuk.','我今天很忙。','waktu','Istirahat yang cukup ya.','好好休息。']];
export const SENTENCES:Sentence[]=sraw.map((t,i)=>({id:`s-${i+1}`,idn:t[0],zh:t[1],scene:t[2],reply:t[3],replyZh:t[4]}));
export const MODULES=[{id:'id',name:'印尼语',status:'学习中'},{id:'en',name:'英语',status:'待扩充'},{id:'supervisor',name:'监理工程师',status:'待扩充'},{id:'mep',name:'一建机电',status:'待扩充'},{id:'safety',name:'注册安全工程师',status:'待扩充'}];

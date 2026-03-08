import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer,
         PieChart, Pie, AreaChart, Area, LineChart, Line, Legend } from "recharts";

/* ── PALETTE ── */
const C={
  orange:"#D97757",terra:"#C96442",deep:"#A3522E",
  dark:"#1C1917",bg:"#F5EFE6",card:"#FFFDF9",
  border:"#EDE0D4",muted:"#78716C",faint:"#A8998A",
  green:"#15803D",greenBg:"#F0FDF4",
  amber:"#B45309",amberBg:"#FFFBEB",
  red:"#991B1B",redBg:"#FEF2F2",
  blue:"#1D4ED8",blueBg:"#EFF6FF",
  purple:"#6D28D9",purpleBg:"#F5F3FF",
};

/* ── RULES: loaded from API (check_rules table) ── */

/* ── LOOKUP MAPS ── */
const LOAI_KCB={"01":"Ngoại trú","02":"Một ngày","03":"Nội trú","04":"K.bệnh","05":"Ngoại trú (YHCT)","06":"Một ngày (YHCT)","07":"Nội trú (YHCT)","08":"Điều trị bán trú","09":"Khám sàng lọc","1":"Ngoại trú","3":"Nội trú"};
const DOI_TUONG={"1.1":"BHYT đúng tuyến","1.2":"BHYT trái tuyến","1.3":"BHYT thông tuyến","2":"Viện phí","3.2":"Cận nghèo","3.3":"Hộ nghèo/CSXH","3.6":"Đối tượng khác"};
const KET_QUA={"1":"Khỏi","2":"Đỡ","3":"Không đổi","4":"Nặng hơn","5":"Tử vong","6":"Xin về","7":"Chuyển tuyến"};
const BENH_ICD={"E11":"Đái tháo đường","I10":"Tăng huyết áp","J20":"Viêm PQ cấp","J06":"NK hô hấp trên","K21":"GERD","O82":"Mổ lấy thai","O80":"Đẻ thường","T00":"Đa chấn thương","I20":"Đau thắt ngực","I69":"Di chứng mạch não","M54":"Đau cột sống","J44":"COPD","R57":"Sốc","I46":"Ngừng tim","D25":"U xơ TC","K65":"Viêm phúc mạc"};
const STATUS_CFG={
  done:   {label:"Hoàn thành",    bg:"#FDF3EC",color:"#9A3412",dot:C.orange},
  pending:{label:"Đang điều trị", bg:"#FFFBEB", color:"#92400E",dot:"#F59E0B"},
  error:  {label:"Lỗi dữ liệu",  bg:"#FEF2F2", color:"#991B1B",dot:"#EF4444"},
};
const XML_META={
  "XML1":{name:"TONG_HOP",icon:"📋",color:"#D97757"},
  "XML2":{name:"CHITIET_THUOC",icon:"💊",color:"#C96442"},
  "XML3":{name:"DVKT_VTYT",icon:"🔬",color:"#A3522E"},
  "XML4":{name:"DICHVU_CLS",icon:"🧪",color:"#B45309"},
  "XML5":{name:"DIEN_BIEN_LS",icon:"📈",color:"#78716C"},
  "XML6":{name:"HIV_ARV",icon:"🔴",color:"#991B1B"},
  "XML7":{name:"GIAY_RA_VIEN",icon:"📄",color:"#1D4ED8"},
  "XML8":{name:"TOM_TAT_HSBA",icon:"📑",color:"#6D28D9"},
  "XML9":{name:"GIAY_CHUNG_SINH",icon:"👶",color:"#15803D"},
  "XML10":{name:"NGHI_DUONG_SK",icon:"🏖",color:"#0369A1"},
  "XML11":{name:"NGHI_VIEC_BHXH",icon:"📝",color:"#7C3AED"},
  "XML13":{name:"CHUYEN_TUYEN",icon:"🚑",color:"#B45309"},
  "XML14":{name:"KHAM_LAI",icon:"🔄",color:"#047857"},
  "Tiền giường":{name:"Tiền giường",icon:"🛏",color:"#9D174D"},
};
const CAT_CFG={
  blank:    {label:"Trống/Bắt buộc",      icon:"⬜",color:C.red,   bg:C.redBg,   n:267},
  format:   {label:"Sai định dạng",        icon:"🔤",color:C.amber, bg:C.amberBg, n:72},
  length:   {label:"Vượt độ dài",          icon:"📏",color:C.blue,  bg:C.blueBg,  n:342},
  logic:    {label:"Logic nghiệp vụ",      icon:"⚙", color:C.purple,bg:C.purpleBg,n:76},
  duplicate:{label:"Trùng lặp",            icon:"🔁",color:C.terra, bg:"#FDF3EC",  n:40},
  invalid:  {label:"Giá trị không hợp lệ",icon:"🚫",color:C.deep,  bg:"#FBF0E8",  n:21},
  lookup:   {label:"Không có trong DM",   icon:"🔍",color:"#0369A1",bg:C.blueBg,  n:12},
  other:    {label:"Khác",                 icon:"•", color:C.muted, bg:"#F5F0EA",  n:82},
};

/* ── CHECK ERRORS: loaded from API (check_errors table) ── */

/* ── DANH MỤC Y TẾ: loaded from API (dm_* tables) ── */

/* ── HỒSƠ DATA (từ 2 file XML thực) ── */
const RECORDS=[
  {id:"BN001",name:"Đoàn Thị Ngọc Trinh",   ns:"07/08/2000",gt:"Nữ", ngayVao:"06/02/2026",ngayRa:"11/02/2026",soNgay:6, khoa:"K26;K27",  benh:"O82",  loai:"03",doi:"1.1",kq:"1",tc:5773246, bhtt:4618597, bncct:1154649,bntt:0,   thuoc:857796, vtyt:8400, status:"done",   thang:2},
  {id:"BN002",name:"Trần Thị Phương",        ns:"14/03/1965",gt:"Nữ", ngayVao:"01/02/2026",ngayRa:"15/02/2026",soNgay:14,khoa:"K024849",  benh:"I46.0",loai:"03",doi:"3.3",kq:"3",tc:14246809,bhtt:14246809,bncct:0,      bntt:0,   thuoc:3200000,vtyt:850000,status:"done",   thang:2},
  {id:"BN003",name:"Nguyễn Thị Đấu",         ns:"22/11/1975",gt:"Nữ", ngayVao:"05/02/2026",ngayRa:"14/02/2026",soNgay:9, khoa:"K024849",  benh:"R57.2",loai:"03",doi:"1.1",kq:"3",tc:11836582,bhtt:9428226, bncct:2357056,bntt:0,   thuoc:2800000,vtyt:620000,status:"done",   thang:2},
  {id:"BN004",name:"Nguyễn Minh Thư",        ns:"15/09/1988",gt:"Nữ", ngayVao:"06/02/2026",ngayRa:"14/02/2026",soNgay:8, khoa:"K26;K27",  benh:"O82",  loai:"03",doi:"3.3",kq:"1",tc:5129094, bhtt:5129094, bncct:0,      bntt:0,   thuoc:980000, vtyt:12000, status:"done",   thang:2},
  {id:"BN005",name:"Nguyễn Thị Bích Thuyền", ns:"03/04/1990",gt:"Nữ", ngayVao:"07/02/2026",ngayRa:"14/02/2026",soNgay:7, khoa:"K26;K27",  benh:"D25",  loai:"03",doi:"1.1",kq:"1",tc:6671684, bhtt:5337347, bncct:1334337,bntt:0,   thuoc:1100000,vtyt:45000, status:"done",   thang:2},
  {id:"BN006",name:"Nguyễn Tấn Lộc",         ns:"30/06/1958",gt:"Nam",ngayVao:"07/02/2026",ngayRa:"—",         soNgay:7, khoa:"K024849",  benh:"J44.1",loai:"03",doi:"3.3",kq:"3",tc:5341907, bhtt:5341907, bncct:0,      bntt:0,   thuoc:1450000,vtyt:280000,status:"pending", thang:2},
  {id:"BN007",name:"Lê Thị Anh Thư",         ns:"18/12/1995",gt:"Nữ", ngayVao:"07/02/2026",ngayRa:"14/02/2026",soNgay:7, khoa:"K26;K27",  benh:"O82",  loai:"03",doi:"3.3",kq:"1",tc:4761006, bhtt:4761006, bncct:0,      bntt:0,   thuoc:860000, vtyt:8400,  status:"done",   thang:2},
  {id:"BN008",name:"Trần Văn Lực",            ns:"09/05/1980",gt:"Nam",ngayVao:"10/02/2026",ngayRa:"13/02/2026",soNgay:3, khoa:"K19",      benh:"K65",  loai:"03",doi:"1.1",kq:"4",tc:937988,  bhtt:750390,  bncct:187598, bntt:0,   thuoc:210000, vtyt:0,     status:"error",   thang:2},
  {id:"BN009",name:"Nguyễn Thị Mum",         ns:"22/08/1958",gt:"Nữ", ngayVao:"14/02/2026",ngayRa:"14/02/2026",soNgay:0, khoa:"K01",      benh:"E11.9",loai:"01",doi:"1.1",kq:"1",tc:88088,   bhtt:88088,   bncct:0,      bntt:0,   thuoc:25000,  vtyt:0,     status:"done",   thang:2},
  {id:"BN010",name:"Phạm Thị Thẳng",         ns:"15/06/1962",gt:"Nữ", ngayVao:"14/02/2026",ngayRa:"14/02/2026",soNgay:0, khoa:"K01",      benh:"I10",  loai:"01",doi:"1.1",kq:"1",tc:126660,  bhtt:126660,  bncct:0,      bntt:0,   thuoc:35000,  vtyt:0,     status:"done",   thang:2},
  {id:"BN011",name:"Nguyễn Văn Thiệu",       ns:"01/01/1958",gt:"Nam",ngayVao:"15/02/2026",ngayRa:"15/02/2026",soNgay:0, khoa:"K01",      benh:"I69.3",loai:"01",doi:"1.1",kq:"1",tc:406322,  bhtt:406322,  bncct:0,      bntt:0,   thuoc:85000,  vtyt:0,     status:"done",   thang:2},
  {id:"BN012",name:"Mai Hoàng Chơn",         ns:"11/09/1972",gt:"Nam",ngayVao:"17/02/2026",ngayRa:"17/02/2026",soNgay:0, khoa:"K01",      benh:"J06.9",loai:"01",doi:"1.2",kq:"1",tc:411162,  bhtt:328930,  bncct:82232,  bntt:51300,thuoc:90000,  vtyt:0,     status:"error",   thang:2},
  {id:"BN013",name:"Nguyễn Thị Hồng",       ns:"10/03/1980",gt:"Nữ", ngayVao:"18/02/2026",ngayRa:"18/02/2026",soNgay:0, khoa:"K01",      benh:"K21",  loai:"01",doi:"1.1",kq:"1",tc:124858,  bhtt:124858,  bncct:0,      bntt:0,   thuoc:40000,  vtyt:0,     status:"done",   thang:2},
  {id:"BN014",name:"Huỳnh Thị Thúy Kiều",   ns:"25/07/1992",gt:"Nữ", ngayVao:"08/02/2026",ngayRa:"15/02/2026",soNgay:7, khoa:"K26;K27",  benh:"O82",  loai:"03",doi:"1.1",kq:"1",tc:4964994, bhtt:3971995, bncct:992999, bntt:0,   thuoc:920000, vtyt:9500,  status:"done",   thang:2},
  {id:"BN015",name:"Huỳnh Hà My",            ns:"04/06/2001",gt:"Nữ", ngayVao:"09/02/2026",ngayRa:"13/02/2026",soNgay:4, khoa:"K27",      benh:"O80",  loai:"03",doi:"3.3",kq:"1",tc:2076580, bhtt:2076580, bncct:0,      bntt:0,   thuoc:380000, vtyt:6000,  status:"done",   thang:2},
];

/* ── IMPORT HISTORY ── */
const IMPORT_HISTORY=[
  {id:1,file:"File_1770793684542_khongmahoa.xml",size:"2.4 MB",ngay:"11/02/2026 16:30",soHS:121,ok:true, loi:0, xmlTypes:["XML1","XML2","XML3","XML4","XML5","XML7","XML8","XML9","XML11"]},
  {id:2,file:"File_1770793315773_khongmahoa.xml", size:"312 KB",ngay:"11/02/2026 14:15",soHS:1,  ok:true, loi:0, xmlTypes:["XML1","XML2","XML3","XML4","XML5","XML7","XML8","XML9"]},
  {id:3,file:"File_1770780001234_khongmahoa.xml", size:"1.8 MB",ngay:"10/02/2026 09:00",soHS:88, ok:false,loi:3, xmlTypes:["XML1","XML2","XML3","XML4","XML5"]},
  {id:4,file:"File_1770770098765_mahoa.xml",       size:"980 KB",ngay:"09/02/2026 15:45",soHS:0,  ok:false,loi:12,xmlTypes:[]},
  {id:5,file:"File_1770760112233_khongmahoa.xml",  size:"3.1 MB",ngay:"08/02/2026 11:20",soHS:156,ok:true, loi:0, xmlTypes:["XML1","XML2","XML3","XML4","XML5","XML7","XML8","XML9"]},
];

/* ── NAVIGATION ── */
const NAV=[
  {group:"TỔNG QUAN",items:[
    {id:"dashboard",icon:"⊞",label:"Dashboard"},
    {id:"import",   icon:"⬆",label:"XML Import"},
    {id:"danhsach", icon:"🗂",label:"Hồ sơ bệnh nhân"},
  ]},
  {group:"QUẢN LÝ",items:[
    {id:"kiemtra",  icon:"✅",label:"Kiểm tra hồ sơ"},
    {id:"lich",     icon:"📅",label:"Lịch trực"},
    {id:"danhmuc",  icon:"☰", label:"Danh mục"},
  ]},
];

const XML_TABS=[
  {id:"xml1", label:"XML1 — Tổng hợp"},
  {id:"xml2", label:"XML2 — Thuốc"},
  {id:"xml3", label:"XML3 — DVKT"},
  {id:"xml4", label:"XML4 — CLS"},
  {id:"xml5", label:"XML5 — Diễn biến"},
  {id:"xml7", label:"XML7 — Ra viện"},
  {id:"xml8", label:"XML8 — Tóm tắt"},
  {id:"xml9", label:"XML9 — Chứng sinh"},
  {id:"xml11",label:"XML11 — BHXH"},
];

const XML_COL_CFG={
  xml2:{headers:["MA_LK","STT","Mã thuốc","Tên thuốc","Hàm lượng","ĐVT","Số lượng","Đơn giá","TT BV","TT BH","BHYT TT","Ngày YL"],fields:["MA_LK","STT","MA_THUOC","TEN_THUOC","HAM_LUONG","DON_VI_TINH","SO_LUONG","DON_GIA","THANH_TIEN_BV","THANH_TIEN_BH","T_BHTT","NGAY_YL"]},
  xml3:{headers:["MA_LK","STT","Mã DV","Tên DV","ĐVT","Số lượng","ĐG BV","ĐG BH","TT BV","TT BH","BHYT TT","Ngày YL"],fields:["MA_LK","STT","MA_DICH_VU","TEN_DICH_VU","DON_VI_TINH","SO_LUONG","DON_GIA_BV","DON_GIA_BH","THANH_TIEN_BV","THANH_TIEN_BH","T_BHTT","NGAY_YL"]},
  xml4:{headers:["MA_LK","STT","Mã DV","Mã chỉ số","Tên chỉ số","Giá trị","ĐVĐ","Mô tả","Kết luận","Ngày KQ"],fields:["MA_LK","STT","MA_DICH_VU","MA_CHI_SO","TEN_CHI_SO","GIA_TRI","DON_VI_DO","MO_TA","KET_LUAN","NGAY_KQ"]},
  xml5:{headers:["MA_LK","STT","Diễn biến LS","Giai đoạn bệnh","Hội chẩn","Phẫu thuật","Thời điểm","Người TH"],fields:["MA_LK","STT","DIEN_BIEN_LS","GIAI_DOAN_BENH","HOI_CHAN","PHAU_THUAT","THOI_DIEM_DBLS","NGUOI_THUC_HIEN"]},
  xml7:{headers:["MA_LK","Số lưu trữ","Mã khoa RV","Ngày vào","Ngày ra","Chẩn đoán RV","PP điều trị","Ghi chú","Mã BS","Ngày CT"],fields:["MA_LK","SO_LUU_TRU","MA_KHOA_RV","NGAY_VAO","NGAY_RA","CHAN_DOAN_RV","PP_DIEUTRI","GHI_CHU","MA_BS","NGAY_CT"]},
  xml8:{headers:["MA_LK","Loại KCB","Ngày vào","Ngày ra","Chẩn đoán vào","Chẩn đoán RV","QT bệnh lý","Tóm tắt KQ","PP điều trị","KQ ĐT"],fields:["MA_LK","MA_LOAI_KCB","NGAY_VAO","NGAY_RA","CHAN_DOAN_VAO","CHAN_DOAN_RV","QT_BENHLY","TOMTAT_KQ","PP_DIEUTRI","KET_QUA_DTRI"]},
  xml9:{headers:["MA_LK","Họ tên NND","Họ tên con","Giới tính","Số con","Cân nặng","Ngày sinh con","Nơi sinh","Tình trạng","Người đỡ đẻ"],fields:["MA_LK","HO_TEN_NND","HO_TEN_CON","GIOI_TINH_CON","SO_CON","CAN_NANG_CON","NGAY_SINH_CON","NOI_SINH_CON","TINH_TRANG_CON","NGUOI_DO_DE"]},
  xml11:{headers:["MA_LK","Số CT","Số seri","Mã BHXH","Chẩn đoán","Số ngày nghỉ","Từ ngày","Đến ngày","Mã BS","Ngày CT"],fields:["MA_LK","SO_CT","SO_SERI","MA_BHXH","CHAN_DOAN_RV","SO_NGAY_NGHI","TU_NGAY","DEN_NGAY","MA_BS","NGAY_CT"]},
};


const vnd=n=>n!=null?Math.round(n).toLocaleString("vi-VN")+" ₫":"-";
const pct=(a,b)=>b>0?Math.round(a/b*100):0;
const TTS={background:C.card,border:`1px solid ${C.border}`,borderRadius:10,fontSize:12,padding:"6px 10px"};

/* ── SHARED UI ── */
function SearchSelect({value,onChange,opts,map,multi}){
  const[open,setOpen]=useState(false);
  const[q,setQ]=useState("");
  const ref=useRef();
  const filtered=opts.filter(o=>o.toLowerCase().includes(q.toLowerCase()));
  const toggleOpt=(o)=>{
    if(!multi){onChange(o);setOpen(false);return;}
    const arr=Array.isArray(value)?value:[];
    if(arr.includes(o))onChange(arr.filter(x=>x!==o));
    else onChange([...arr,o]);
  };
  const displayVal=multi?(Array.isArray(value)?value:[]).length>0?`${(Array.isArray(value)?value:[]).length} đã chọn`:"Tất cả":map[value]||value||"Tất cả";
  return(
    <div style={{position:"relative"}} ref={ref}>
      <button onClick={()=>setOpen(!open)} style={{...Inp,width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}}>
        <span>{displayVal}</span>
        <span style={{fontSize:10,opacity:0.5}}>▼</span>
      </button>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,background:C.card,border:`1px solid ${C.border}`,borderRadius:8,marginTop:2,zIndex:100,maxHeight:260,overflow:"auto",boxShadow:"0 4px 12px rgba(0,0,0,0.1)"}}>
          <div style={{padding:"8px 8px",borderBottom:`1px solid ${C.border}`}}>
            <input placeholder="Tìm kiếm..." value={q} onChange={e=>setQ(e.target.value)} style={{...Inp,width:"100%",fontSize:12}} onKeyDown={e=>e.stopPropagation()}/>
          </div>
          <div style={{maxHeight:200,overflowY:"auto"}}>
            {multi&&(
              <div style={{padding:"6px 8px",borderBottom:`1px solid ${C.border}`,display:"flex",gap:8}}>
                <button onClick={()=>onChange(opts)} style={{flex:1,height:24,fontSize:11,border:`1px solid ${C.border}`,background:"transparent",borderRadius:6,cursor:"pointer"}}>Tất cả</button>
                <button onClick={()=>onChange([])} style={{flex:1,height:24,fontSize:11,border:`1px solid ${C.border}`,background:"transparent",borderRadius:6,cursor:"pointer"}}>Xoá chọn</button>
              </div>
            )}
            {filtered.length===0?(
              <div style={{padding:"12px 8px",fontSize:11,color:C.faint,textAlign:"center"}}>Không có kết quả</div>
            ):(
              filtered.map(o=>(
                <div key={o} onClick={()=>toggleOpt(o)} style={{padding:"8px 12px",cursor:"pointer",display:"flex",alignItems:"center",gap:8,background:multi&&(Array.isArray(value)?value:[]).includes(o)?`${C.orange}12`:"transparent"}}>
                  {multi&&<input type="checkbox" checked={(Array.isArray(value)?value:[]).includes(o)} onChange={()=>{}} style={{cursor:"pointer"}}/>}
                  <span style={{fontSize:12,color:C.dark}}>{map[o]||o}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function KPICard({icon,label,value,sub,accent=C.orange,trend,mini}){
  return(
    <div style={{background:C.card,borderRadius:mini?10:13,padding:mini?"11px 13px":"14px 17px",border:`1px solid ${C.border}`,boxShadow:"0 2px 10px rgba(180,120,80,0.07)",display:"flex",flexDirection:"column",gap:6}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div style={{width:34,height:34,borderRadius:9,background:accent+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>{icon}</div>
        {trend!=null&&<span style={{fontSize:10,fontWeight:700,color:trend>=0?C.green:C.red,background:trend>=0?C.greenBg:C.redBg,padding:"2px 7px",borderRadius:20}}>{trend>=0?"▲":"▼"}{Math.abs(trend)}%</span>}
      </div>
      <div>
        <div style={{fontSize:9.5,fontWeight:700,color:C.faint,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:2}}>{label}</div>
        <div style={{fontSize:mini?18:21,fontWeight:900,color:accent,lineHeight:1.1}}>{value}</div>
        {sub&&<div style={{fontSize:10.5,color:C.muted,marginTop:2}}>{sub}</div>}
      </div>
    </div>
  );
}
function PBar({label,value,total,color,sub}){
  const p=pct(value,total);
  return(
    <div style={{marginBottom:8}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
        <span style={{fontSize:11.5,color:C.muted}}>{label}{sub&&<span style={{fontSize:10,color:C.faint,marginLeft:4}}>{sub}</span>}</span>
        <span style={{fontSize:11.5,fontWeight:700,color}}>{p}% · {vnd(value)}</span>
      </div>
      <div style={{height:5,background:"#EDE0D4",borderRadius:3,overflow:"hidden"}}>
        <div style={{width:`${p}%`,height:"100%",background:`linear-gradient(90deg,${color},${color}BB)`,borderRadius:3,transition:"width .6s"}}/>
      </div>
    </div>
  );
}
const Inp={height:34,padding:"0 10px",borderRadius:8,border:`1.5px solid #EDE0D4`,fontSize:12.5,color:"#1C1917",background:"#FDFAF7",outline:"none",boxSizing:"border-box",fontFamily:"sans-serif"};
const Lbl={fontSize:10,fontWeight:700,color:"#78716C",marginBottom:3,letterSpacing:"0.05em",display:"block",textTransform:"uppercase"};
const TdS={padding:"8px 11px",borderBottom:"1px solid #F5EDE2",color:"#44403C",whiteSpace:"nowrap",verticalAlign:"middle",fontSize:12.5};
const fmtGia=n=>n!=null?Math.round(n).toLocaleString("vi-VN"):"-";

/* ══════════════════════════════════════════════════════════════
   MAIN APP — Sidebar + Page Router
══════════════════════════════════════════════════════════════ */
export default function App(){
  const [page,setPage]         = useState("dashboard");
  const [collapsed,setCollapsed]= useState(false);
  /* Dashboard filters */
  const [fNam,setFNam]         = useState("2026");
  const [fThang,setFThang]     = useState("Tất cả");
  const [fKhoa,setFKhoa]       = useState([]);
  const [fLoai,setFLoai]       = useState("Tất cả");
  const [fDoi,setFDoi]         = useState("Tất cả");
  const [fKQ,setFKQ]           = useState("Tất cả");
  const [fBenh,setFBenh]       = useState([]);
  /* List filters + data */
  const [lSearch,setLSearch]   = useState("");
  const [lLoaiKCB,setLLoaiKCB] = useState("");
  const [lDoiTuong,setLDoiTuong] = useState("");
  const [lKetQua,setLKetQua]   = useState("");
  const [lThang,setLThang]     = useState("");
  const [lNam,setLNam]         = useState("");
  const [lCskcb,setLCskcb]    = useState("");
  const [importThangQT,setImportThangQT] = useState(String(new Date().getMonth()+1));
  const [importNamQT,setImportNamQT]     = useState(String(new Date().getFullYear()));
  const [hoSoData,setHoSoData] = useState({data:[],total:0,last_page:1});
  const [hoSoPage,setHoSoPage] = useState(1);
  const [hoSoPerPage,setHoSoPerPage] = useState(25);
  const [hoSoLoading,setHoSoLoading] = useState(false);
  const [hoSoFiltersData,setHoSoFiltersData] = useState(null);
  const searchTimer = useRef(null);
  const [debouncedSearch,setDebouncedSearch] = useState("");
  const [hovRow,setHovRow]     = useState(null);
  /* XML Tabs */
  const [xmlTab,setXmlTab]     = useState("xml1");
  const [xmlTabData,setXmlTabData] = useState({data:[],total:0,last_page:1});
  const [xmlTabPage,setXmlTabPage] = useState(1);
  const [xmlTabLoading,setXmlTabLoading] = useState(false);
  /* Import */
  const [importFiles,setImportFiles] = useState([]);
  const [importing,setImporting]     = useState(false);
  const [importProg,setImportProg]   = useState(0);
  const [importStep,setImportStep]   = useState(0);
  const [importDone,setImportDone]   = useState(false);
  const [importResult,setImportResult] = useState(null);
  const [importError,setImportError]   = useState(null);
  const [dragOver,setDragOver]       = useState(false);
  const fileRef = useRef();
  /* Kiemtra */
  const [ktTab,setKtTab]       = useState("tongquan");
  const [ktMode,setKtMode]     = useState("nhap");
  const [rXML,setRXML]         = useState("Tất cả");
  const [rCat,setRCat]         = useState("Tất cả");
  const [rSearch,setRSearch]   = useState("");
  const [rPage,setRPage]       = useState(1);
  const [eXML,setEXML]         = useState("Tất cả");
  const [eCat,setECat]         = useState("Tất cả");
  const [eBN,setEBN]           = useState("");
  const [selErr,setSelErr]     = useState(null);
  const PAGE_SZ=25;
  /* Errors data from API */
  const [errorsData,setErrorsData] = useState({data:[],total:0,last_page:1});
  const [errorsLoading,setErrorsLoading] = useState(false);
  const [errorStats,setErrorStats] = useState({total:0,ho_so_count:0,by_category:{},by_xml:{}});
  const [errPage,setErrPage] = useState(1);
  /* Rules data from API */
  const [rulesData,setRulesData] = useState({data:[],total:0,last_page:1});
  const [rulesLoading,setRulesLoading] = useState(false);
  const [ruleStats,setRuleStats] = useState({total:0,by_category:{},by_xml:{}});
  const [modeCounts,setModeCounts] = useState({nhap:0,sau:0,his:0});
  const [ruleModal,setRuleModal] = useState(null);
  const [ruleSaving,setRuleSaving] = useState(false);
  const ruleFileRef = useRef();

  /* Danh mục state */
  const [dmTab,setDmTab]       = useState("khoa");
  const [dmData,setDmData]     = useState({data:[],total:0,last_page:1});
  const [dmLoading,setDmLoading] = useState(false);
  const [dmModal,setDmModal]   = useState(null);
  const [dmSearch,setDmSearch] = useState("");
  const [dmPage,setDmPage]     = useState(1);
  const [dmSaving,setDmSaving] = useState(false);
  const [dmCskcbFilter,setDmCskcbFilter] = useState("");
  const [dmHieuluc,setDmHieuluc] = useState("");
  const [dvktLoai,setDvktLoai] = useState("");
  const DM_PAGE_SZ=20;
  /* Import Excel */
  const [dmImporting,setDmImporting] = useState(false);
  const [dmDropOpen,setDmDropOpen] = useState(false);
  const [dmImportPreview,setDmImportPreview] = useState(null);
  const [previewLimit,setPreviewLimit] = useState(100);
  const dmFileRef = useRef();
  /* User management state */
  const [dmUsers,setDmUsers] = useState({data:[],total:0,last_page:1});
  const [dmUsersPage,setDmUsersPage] = useState(1);
  const [dmUsersLoading,setDmUsersLoading] = useState(false);
  const [dmRoles,setDmRoles] = useState([]);
  const [dmOrgs,setDmOrgs] = useState([]);
  const [dmUserModal,setDmUserModal] = useState(null);
  const [dmUserForm,setDmUserForm] = useState({});
  const [dmUserSaving,setDmUserSaving] = useState(false);

  /* ── Auth ── */
  const [authToken,setAuthToken] = useState(()=>localStorage.getItem("token")||"");
  const [authUser,setAuthUser] = useState(null);
  const [authLoading,setAuthLoading] = useState(true);
  const [loginEmail,setLoginEmail] = useState("");
  const [loginPass,setLoginPass] = useState("");
  const [loginErr,setLoginErr] = useState("");
  const [loginLoading,setLoginLoading] = useState(false);

  const apiFetch = useCallback((url, opts={})=>{
    const headers={"Accept":"application/json",...(opts.headers||{})};
    if(authToken) headers["Authorization"]=`Bearer ${authToken}`;
    if(!(opts.body instanceof FormData)) headers["Content-Type"]="application/json";
    return fetch(url,{...opts,headers});
  },[authToken]);

  /* ── Date format helper: "202602180805" → "18/02/2026" ── */
  const fmtDate = (s) => {
    if (!s || s.length < 8) return "—";
    return `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}`;
  };
  const lkp = (arr, ma) => arr?.find(r => r.ma === String(ma))?.ten || ma || "—";

  /* ── Debounce search ── */
  const handleSearchChange = useCallback((val) => {
    setLSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setDebouncedSearch(val); setHoSoPage(1); }, 400);
  }, []);

  /* ── Auth: check session on mount ── */
  useEffect(()=>{
    if(!authToken){setAuthLoading(false);return;}
    fetch("/api/me",{headers:{"Accept":"application/json","Authorization":`Bearer ${authToken}`}})
      .then(r=>{if(!r.ok)throw new Error();return r.json();})
      .then(d=>setAuthUser(d.user))
      .catch(()=>{localStorage.removeItem("token");setAuthToken("");})
      .finally(()=>setAuthLoading(false));
  },[]);

  const handleLogin=async()=>{
    setLoginLoading(true);setLoginErr("");
    try{
      const res=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({email:loginEmail,password:loginPass})});
      const data=await res.json();
      if(!res.ok)throw new Error(data.errors?.email?.[0]||data.message||"Lỗi đăng nhập");
      localStorage.setItem("token",data.token);setAuthToken(data.token);setAuthUser(data.user);
    }catch(e){setLoginErr(e.message);}
    setLoginLoading(false);
  };

  const handleLogout=async()=>{
    await apiFetch("/api/logout",{method:"POST"}).catch(()=>{});
    localStorage.removeItem("token");setAuthToken("");setAuthUser(null);
  };

  /* ── Fetch hồ sơ from API ── */
  const isSA = authUser?.role==="super_admin";
  const isAdmin = isSA || authUser?.role==="org_admin";
  const fetchHoSo = useCallback(async () => {
    if (isSA && !lCskcb) {
      setHoSoData({data:[],total:0,last_page:1});
      setHoSoLoading(false);
      return;
    }
    setHoSoLoading(true);
    try {
      const p = new URLSearchParams();
      p.set("page", hoSoPage);
      p.set("per_page", hoSoPerPage);
      if (debouncedSearch) p.set("search", debouncedSearch);
      if (lLoaiKCB) p.set("ma_loai_kcb", lLoaiKCB);
      if (lDoiTuong) p.set("ma_doituong_kcb", lDoiTuong);
      if (lKetQua) p.set("ket_qua_dtri", lKetQua);
      if (lThang) p.set("thang_qt", lThang);
      if (lNam) p.set("nam_qt", lNam);
      if (lCskcb) p.set("ma_cskcb", lCskcb);
      const res = await apiFetch(`/api/ho-so?${p}`);
      const json = await res.json();
      setHoSoData(json);
    } catch (e) { console.error("fetchHoSo error", e); }
    setHoSoLoading(false);
  }, [hoSoPage, hoSoPerPage, debouncedSearch, lLoaiKCB, lDoiTuong, lKetQua, lThang, lNam, lCskcb, isSA]);

  useEffect(() => { if (page === "danhsach" && xmlTab === "xml1") fetchHoSo(); }, [page, fetchHoSo, xmlTab]);

  const fetchXmlTab = useCallback(async () => {
    if (xmlTab === "xml1") return;
    if (isSA && !lCskcb) {
      setXmlTabData({data:[],total:0,last_page:1});
      setXmlTabLoading(false);
      return;
    }
    setXmlTabLoading(true);
    try {
      const p = new URLSearchParams();
      p.set("page", xmlTabPage);
      p.set("per_page", hoSoPerPage);
      if (debouncedSearch) p.set("search", debouncedSearch);
      if (lCskcb) p.set("ma_cskcb", lCskcb);
      if (lThang) p.set("thang_qt", lThang);
      if (lNam) p.set("nam_qt", lNam);
      const res = await apiFetch(`/api/xml-data/${xmlTab}?${p}`);
      const json = await res.json();
      setXmlTabData(json);
    } catch (e) { console.error("fetchXmlTab error", e); }
    setXmlTabLoading(false);
  }, [xmlTab, xmlTabPage, hoSoPerPage, debouncedSearch, lCskcb, lThang, lNam, isSA]);

  useEffect(() => { if (page === "danhsach" && xmlTab !== "xml1") fetchXmlTab(); }, [page, fetchXmlTab, xmlTab]);

  useEffect(() => {
    if (page === "danhsach" && !hoSoFiltersData) {
      apiFetch("/api/ho-so/filters").then(r => r.json()).then(setHoSoFiltersData).catch(() => {});
    }
  }, [page, hoSoFiltersData]);

  /* ── DM API URL mapping ── */
  const DM_API={khoa:"/api/dm-khoa",dvkt:"/api/dm-dvkt",nv_yte:"/api/dm-nhanvien",benh_icd:"/api/dm-benh-icd",don_vi:"/api/dm-donvi",thiet_bi:"/api/dm-thiet-bi"};
  const DM_KEY={khoa:"id",dvkt:"id",nv_yte:"id",benh_icd:"ma",don_vi:"id",thiet_bi:"id"};

  /* ── fetchDm: load paginated DM data from API ── */
  const fetchDm=useCallback(async()=>{
    setDmLoading(true);
    try{
      const p=new URLSearchParams();
      p.set("page",dmPage);p.set("per_page",DM_PAGE_SZ);
      if(dmSearch)p.set("search",dmSearch);
      if(isAdmin && dmCskcbFilter && (dmTab==="dvkt"||dmTab==="nv_yte"||dmTab==="thiet_bi")) p.set("cskcb",dmCskcbFilter);
      if((dmTab==="benh_icd"||dmTab==="don_vi"||dmTab==="thiet_bi") && dmHieuluc!=="") p.set("hieuluc",dmHieuluc);
      if(dmTab==="don_vi" && dmHieuluc!=="") p.set("hoatdong",dmHieuluc);
      if(dmTab==="dvkt" && dvktLoai) p.set("loai",dvktLoai);
      const res=await apiFetch(`${DM_API[dmTab]}?${p}`);
      if(res.ok)setDmData(await res.json());
    }catch(e){console.error(e);}
    setDmLoading(false);
  },[dmTab,dmPage,dmSearch,dmCskcbFilter,dmHieuluc,dvktLoai,isAdmin,apiFetch]);

  useEffect(()=>{if(page==="danhmuc"&&dmTab!=="users")fetchDm();},[page,dmTab,dmPage,dmSearch,dmCskcbFilter,dmHieuluc,fetchDm]);

  /* ── DM CRUD via API ── */
  const handleDmSave=async(form)=>{
    setDmSaving(true);
    try{
      const entity=dmModal.entity;
      const key=DM_KEY[entity];
      const isEdit=dmModal.type==="EDIT";
      const url=isEdit?`${DM_API[entity]}/${form[key]}`:DM_API[entity];
      const res=await apiFetch(url,{method:isEdit?"PUT":"POST",body:JSON.stringify(form)});
      if(!res.ok){const err=await res.json();alert(err.message||"Lỗi lưu");setDmSaving(false);return;}
      fetchDm();
    }catch(e){alert("Lỗi: "+e.message);}
    setDmSaving(false);
    setDmModal(null);
  };

  const handleDmDelete=async(entity,key,val)=>{
    if(!confirm("Xác nhận xoá?"))return;
    try{
      const res=await apiFetch(`${DM_API[entity]}/${val}`,{method:"DELETE"});
      if(res.ok)fetchDm();
      else{const err=await res.json();alert(err.message||"Lỗi xoá");}
    }catch(e){alert("Lỗi: "+e.message);}
  };

  /* ── handleDmFileChange: upload file to backend import API ── */
  /* ── Validate import rows per entity ── */
  const validateDmRows=(entity,rows)=>{
    const errs=[];
    rows.forEach((row,i)=>{
      if(entity==="khoa"){
        if(!row[2]&&row[2]!==0) errs.push({row:i,msg:"Thiếu Mã khoa (cột C)"});
        if(!row[3]) errs.push({row:i,msg:"Thiếu Tên khoa (cột D)"});
      }else if(entity==="dvkt"){
        // Multi-sheet: validation is loose since backend detects sheet type
        if(!row[1]) errs.push({row:i,msg:"Thiếu Mã tương đương (cột B)"});
        if(!row[2]) errs.push({row:i,msg:"Thiếu Tên DVKT (cột C)"});
      }else if(entity==="nv_yte"){
        if(!row[4]) errs.push({row:i,msg:"Thiếu Mã BHXH (cột E)"});
        if(!row[5]) errs.push({row:i,msg:"Thiếu Họ tên (cột F)"});
      }else if(entity==="don_vi"){
        if(!row[0]&&row[0]!==0) errs.push({row:i,msg:"Thiếu Mã (cột A)"});
        if(!row[1]) errs.push({row:i,msg:"Thiếu Tên đơn vị (cột B)"});
      }else if(entity==="thiet_bi"){
        if(!row[1]) errs.push({row:i,msg:"Thiếu Tên TB (cột B)"});
        if(!row[7]) errs.push({row:i,msg:"Thiếu Mã máy (cột H)"});
      }
    });
    return errs;
  };

  const handleDmFileChange = async (e) => {
    const file = e.target.files[0];
    if(!file) return;
    e.target.value = "";
    try{
      const XLSXModule = await import("xlsx");
      const XLSX = XLSXModule.default || XLSXModule;
      const ab=await file.arrayBuffer();
      const wb=XLSX.read(ab);
      // Read all sheets and merge rows
      let headers=[];
      let dataRows=[];
      wb.SheetNames.forEach((name,idx)=>{
        const ws=wb.Sheets[name];
        const rawRows=XLSX.utils.sheet_to_json(ws,{header:1});
        if(rawRows.length<2)return;
        if(idx===0) headers=rawRows[0].map(h=>h!=null?String(h):"");
        const rows=rawRows.slice(1).filter(r=>r.some(c=>c!=null&&c!==""));
        dataRows=dataRows.concat(rows);
      });
      if(!dataRows.length){alert("File không có dữ liệu");return;}
      const errors=validateDmRows(dmTab,dataRows);
      setPreviewLimit(100);
      setDmImportPreview({file,headers,rows:dataRows,errors,entity:dmTab});
    }catch(err){alert("Lỗi đọc file: "+err.message);}
  };

  const handleConfirmImport=async()=>{
    if(!dmImportPreview)return;
    setDmImporting(true);
    try{
      const fd=new FormData();
      fd.append("file",dmImportPreview.file);
      const res=await apiFetch(`${DM_API[dmImportPreview.entity]}/import`,{method:"POST",body:fd});
      const data=await res.json();
      if(res.ok){
        alert(`Import thành công: ${data.inserted} thêm mới, ${data.updated} cập nhật${data.errors?.length?`, ${data.errors.length} lỗi bên server`:""}`);
        fetchDm();
        // Auto-download error file if there are server errors
        if(data.error_rows?.length>0){
          try{
            const XLSXModule=await import("xlsx");
            const XLSX=XLSXModule.default||XLSXModule;
            const hdrs=data.headers||[];
            const errData=[[...hdrs,"Mã BHXH","Họ tên","Dòng","Lỗi"]];
            data.error_rows.forEach(er=>{
              const rowData=er.data||[];
              errData.push([...rowData,er.ma_bhxh||"",er.ho_ten||"",er.row,er.msg]);
            });
            const ws=XLSX.utils.aoa_to_sheet(errData);
            const wb=XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb,ws,"Lỗi Import");
            XLSX.writeFile(wb,`loi_import_${dmImportPreview.entity}.xlsx`);
          }catch(e){console.error("Export error file failed:",e);}
        }
      }else{
        alert(data.message||"Lỗi import");
      }
    }catch(err){alert("Lỗi import: "+err.message);}
    setDmImportPreview(null);
    setDmImporting(false);
  };

  const handleExportErrors=async()=>{
    if(!dmImportPreview)return;
    const XLSXModule = await import("xlsx");
    const XLSX = XLSXModule.default || XLSXModule;
    const{headers,rows,errors}=dmImportPreview;
    const errorRowSet=new Set(errors.map(e=>e.row));
    const errData=[[...headers,"Lỗi"]];
    rows.forEach((row,i)=>{
      if(!errorRowSet.has(i))return;
      const msgs=errors.filter(e=>e.row===i).map(e=>e.msg).join("; ");
      const r=[];for(let c=0;c<headers.length;c++)r.push(row[c]!=null?row[c]:"");
      r.push(msgs);
      errData.push(r);
    });
    const ws=XLSX.utils.aoa_to_sheet(errData);
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Lỗi");
    XLSX.writeFile(wb,`loi_import_${dmImportPreview.entity}.xlsx`);
  };

  const handleDmTemplate = async () => {
    setDmDropOpen(false);
    try {
      const res = await apiFetch(`${DM_API[dmTab]}/template`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `mau_${dmTab}.xlsx`; a.click();
        URL.revokeObjectURL(url);
      }
    } catch(err) { alert("Lỗi tải file mẫu: "+err.message); }
  };

  const handleDmExport = async () => {
    try {
      const p = new URLSearchParams();
      if (dmSearch) p.set("search", dmSearch);
      const res = await apiFetch(`${DM_API[dmTab]}/export?${p}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `dm_${dmTab}_export.xlsx`; a.click();
        URL.revokeObjectURL(url);
      }
    } catch(err) { alert("Lỗi xuất báo cáo: "+err.message); }
  };

  useEffect(() => {
    if (!dmDropOpen) return;
    const close = (e) => { if(!e.target.closest("[data-dm-drop]")) setDmDropOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [dmDropOpen]);

  /* ── Filtered records ── */
  const filtRec=useMemo(()=>RECORDS.filter(r=>{
    if(fLoai!=="Tất cả"&&r.loai!==fLoai)return false;
    if(fDoi!=="Tất cả"&&r.doi!==fDoi)return false;
    if(fKQ!=="Tất cả"&&r.kq!==fKQ)return false;
    if(fKhoa.length>0&&!r.khoa.split(";").some(k=>fKhoa.includes(k.trim())))return false;
    if(fBenh.length>0&&!fBenh.some(b=>r.benh.startsWith(b)))return false;
    return true;
  }),[fLoai,fDoi,fKQ,fKhoa,fBenh]);

  const kpi=useMemo(()=>{
    const n=filtRec.length;
    const tc=filtRec.reduce((s,r)=>s+r.tc,0);
    const bhtt=filtRec.reduce((s,r)=>s+r.bhtt,0);
    const bncct=filtRec.reduce((s,r)=>s+r.bncct,0);
    const thuoc=filtRec.reduce((s,r)=>s+r.thuoc,0);
    const vtyt=filtRec.reduce((s,r)=>s+r.vtyt,0);
    const noitru=filtRec.filter(r=>r.loai==="03");
    const avgNg=noitru.length>0?(noitru.reduce((s,r)=>s+(+r.soNgay||0),0)/noitru.length).toFixed(1):"0";
    const khoi=filtRec.filter(r=>r.kq==="1").length;
    const errs=filtRec.filter(r=>r.status==="error").length;
    const pend=filtRec.filter(r=>r.status==="pending").length;
    return{n,tc,bhtt,bncct,thuoc,vtyt,dvkt:tc-thuoc-vtyt,noitru:noitru.length,ngoaitru:n-noitru.length,avgNg,khoi,errs,pend,rateBH:pct(bhtt,tc),avgChi:n>0?Math.round(tc/n):0};
  },[filtRec]);

  /* ── Kiemtra: fetch rules from API ── */
  const fetchRules=useCallback(async()=>{
    setRulesLoading(true);
    try{
      const p=new URLSearchParams();
      p.set("page",rPage);p.set("per_page",PAGE_SZ);
      if(rSearch)p.set("search",rSearch);
      if(rXML!=="Tất cả")p.set("xml_type",rXML);
      if(rCat!=="Tất cả")p.set("loai_kiem_tra",rCat);
      p.set("mode",ktMode);
      const res=await apiFetch(`/api/check-rules?${p}`);
      if(res.ok)setRulesData(await res.json());
    }catch(e){console.error(e);}
    setRulesLoading(false);
  },[rPage,rSearch,rXML,rCat,ktMode,apiFetch]);

  const fetchRuleStats=useCallback(async()=>{
    try{
      const res=await apiFetch(`/api/check-rules/stats?mode=${ktMode}`);
      if(res.ok)setRuleStats(await res.json());
    }catch(e){console.error(e);}
  },[ktMode,apiFetch]);

  useEffect(()=>{if(page==="kiemtra"&&ktTab==="rules")fetchRules();},[page,ktTab,fetchRules]);
  useEffect(()=>{if(page==="kiemtra")fetchRuleStats();},[page,fetchRuleStats]);

  const fetchModeCounts=useCallback(async()=>{
    try{
      const [r1,r2,r3]=await Promise.all([
        apiFetch("/api/check-rules/stats?mode=nhap"),
        apiFetch("/api/check-rules/stats?mode=sau"),
        apiFetch("/api/check-rules/stats?mode=his"),
      ]);
      const [d1,d2,d3]=await Promise.all([r1.json(),r2.json(),r3.json()]);
      setModeCounts({nhap:d1.total||0,sau:d2.total||0,his:d3.total||0});
    }catch(e){console.error(e);}
  },[apiFetch]);
  useEffect(()=>{if(page==="kiemtra")fetchModeCounts();},[page,fetchModeCounts]);

  const pagedRules=rulesData.data;
  const totalPages=rulesData.last_page;

  /* Errors fetch from API */
  const fetchErrors=useCallback(async()=>{
    setErrorsLoading(true);
    try{
      const p=new URLSearchParams();
      p.set("page",errPage);p.set("per_page",PAGE_SZ);
      if(eBN)p.set("search",eBN);
      if(eXML!=="Tất cả")p.set("xml_type",eXML);
      if(eCat!=="Tất cả")p.set("loai_loi",eCat);
      const res=await apiFetch(`/api/check-errors?${p}`);
      if(res.ok)setErrorsData(await res.json());
    }catch(e){console.error(e);}
    setErrorsLoading(false);
  },[errPage,eBN,eXML,eCat,apiFetch]);

  const fetchErrorStats=useCallback(async()=>{
    try{
      const res=await apiFetch("/api/check-errors/stats");
      if(res.ok)setErrorStats(await res.json());
    }catch(e){console.error(e);}
  },[apiFetch]);

  useEffect(()=>{if(page==="kiemtra"&&ktTab==="chitiet")fetchErrors();},[page,ktTab,fetchErrors]);
  useEffect(()=>{if(page==="kiemtra")fetchErrorStats();},[page,fetchErrorStats]);

  const filtErrors=errorsData.data;
  const errTotalPages=errorsData.last_page;

  /* ── Dashboard charts ── */
  const trendData=[
    {t:"T10/25",hs:72, tc:88, bh:78},
    {t:"T11/25",hs:95, tc:112,bh:100},
    {t:"T12/25",hs:110,tc:145,bh:130},
    {t:"T1/26", hs:88, tc:98, bh:87},
    {t:"T2/26", hs:122,tc:Math.round(kpi.tc/1e6),bh:Math.round(kpi.bhtt/1e6)},
  ];
  const benhChart=Object.entries(filtRec.reduce((a,r)=>{const k=r.benh.slice(0,3);a[k]=(a[k]||0)+1;return a},{}))
    .sort((a,b)=>b[1]-a[1]).slice(0,7).map(([c,n])=>({name:BENH_ICD[c]||c,n,fill:[C.orange,C.terra,C.deep,C.amber,C.green,C.purple,C.red][Object.keys(BENH_ICD).indexOf(c)%7]}));
  const khoaChart=Object.entries(filtRec.reduce((a,r)=>{r.khoa.split(";").forEach(k=>{const kk=k.trim();if(kk)a[kk]=(a[kk]||0)+1;});return a},{}))
    .sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>({khoa:k,so:v}));
  const kqChart=[
    {name:"Khỏi",value:filtRec.filter(r=>r.kq==="1").length,fill:C.green},
    {name:"Đỡ",  value:filtRec.filter(r=>r.kq==="2").length,fill:C.orange},
    {name:"Không đổi",value:filtRec.filter(r=>r.kq==="3").length,fill:"#F59E0B"},
    {name:"Nặng",value:filtRec.filter(r=>r.kq==="4").length,fill:C.red},
  ].filter(d=>d.value>0);
  const doiChart=Object.entries(filtRec.reduce((a,r)=>{a[r.doi]=(a[r.doi]||0)+1;return a},{}))
    .map(([k,v])=>({name:DOI_TUONG[k]||k,value:v,fill:[C.orange,C.terra,C.deep,C.amber][Object.keys(DOI_TUONG).indexOf(k)%4]}));

  /* ── Kiemtra charts ── */
  const xmlRuleChart=useMemo(()=>Object.entries(XML_META).map(([xml,m])=>({xml,n:ruleStats.by_xml?.[xml]||0,fill:m.color})).filter(d=>d.n>0),[ruleStats]);
  const catRuleChart=useMemo(()=>Object.entries(CAT_CFG).map(([k,c])=>({name:c.label,n:ruleStats.by_category?.[k]||0,fill:c.color})).filter(d=>d.n>0),[ruleStats]);
  const errXMLChart=useMemo(()=>Object.keys(XML_META).map(xml=>({xml,n:errorStats.by_xml?.[xml]||0,fill:XML_META[xml]?.color||C.muted})).filter(d=>d.n>0),[errorStats]);

  /* ── Import ── */
  const IMPORT_STEPS=["Upload file (chunked)","Kiểm tra mã CSKCB","Đếm hồ sơ","Validate & Import XML1","Validate & Import XML2 Thuốc","Validate & Import XML3 DVKT","Validate XML4–XML5","Validate XML7–XML11","Ghi vào cơ sở dữ liệu","Hoàn tất"];
  const CHUNK_SIZE=5*1024*1024; // 5MB per chunk
  const startImport=async()=>{
    if(!importFiles.length)return;
    setImporting(true);setImportProg(0);setImportStep(0);setImportDone(false);setImportResult(null);setImportError(null);
    try{
      const file=importFiles[0];
      const totalChunks=Math.ceil(file.size/CHUNK_SIZE);
      let importId=null;

      // Phase 1: Chunked upload
      setImportStep(0);
      for(let i=0;i<totalChunks;i++){
        const chunk=file.slice(i*CHUNK_SIZE,(i+1)*CHUNK_SIZE);
        const fd=new FormData();
        fd.append('chunk',chunk,file.name);
        fd.append('chunk_index',i);
        fd.append('total_chunks',totalChunks);
        fd.append('file_name',file.name);
        if(importId)fd.append('import_id',importId);
        const res=await apiFetch('/api/xml-import/upload-chunk',{method:'POST',body:fd});
        if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.error||e.message||'Upload chunk failed');}
        const data=await res.json();
        if(i===0)importId=data.import_id;
        setImportProg(Math.round(5+(i/totalChunks)*25));
      }

      // Phase 2: Dispatch processing job
      setImportStep(1);setImportProg(32);
      const procRes=await apiFetch(`/api/xml-import/${importId}/process`,{method:'POST'});
      if(!procRes.ok){const e=await procRes.json().catch(()=>({}));throw new Error(e.error||'Process dispatch failed');}

      // Phase 3: Poll status until completed/failed
      setImportStep(2);setImportProg(35);
      const poll=()=>new Promise((resolve,reject)=>{
        const check=async()=>{
          try{
            const res=await apiFetch(`/api/xml-import/${importId}/status`);
            const d=await res.json();
            if(d.status==='completed'){
              setImportStep(9);setImportProg(100);
              setImportResult(d);
              resolve(d);
            }else if(d.status==='failed'){
              reject(new Error(d.error_message||'Processing failed'));
            }else if(d.status==='processing'){
              const pct=d.total_ho_so>0?35+Math.round((d.so_ho_so/d.total_ho_so)*60):40;
              setImportProg(Math.min(pct,95));
              const step=d.total_ho_so>0?Math.min(3+Math.floor((d.so_ho_so/d.total_ho_so)*5),8):3;
              setImportStep(step);
              setTimeout(check,2000);
            }else{
              // queued or uploading
              setImportProg(33);
              setTimeout(check,2000);
            }
          }catch(e){reject(e);}
        };
        check();
      });
      await poll();
      setImporting(false);setImportDone(true);
    }catch(err){
      setImportError(err.message);setImporting(false);setImportDone(true);
    }
  };

  /* ── Danh Mục Modal (inline inside App) ── */
  const DmModalComp=({modal,onClose,onSave})=>{
    const[form,setForm]=useState(modal?.item||{});
    const handleSave=()=>{onSave(form);onClose();};
    if(!modal)return null;
    const{entity,type,item}=modal;
    const reqFields=entity==="khoa"||entity==="benh_icd"||entity==="don_vi"?["ma","ten"]:entity==="thiet_bi"?["ten_tb","ma_may"]:entity==="nv_yte"?["ma_bhxh","ho_ten"]:entity==="dvkt"?["ma_tuong_duong","ten_dvkt_pheduyet"]:["ma_tuong_duong","ten_dvkt_pheduyet"];
    const isValid=reqFields.every(f=>form[f]);
    const mWidth=entity==="nv_yte"||entity==="don_vi"||entity==="benh_icd"||entity==="khoa"||entity==="dvkt"?720:480;
    return(
      <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:999}}>
        <div style={{background:C.card,borderRadius:13,width:"calc(100% - 32px)",maxWidth:mWidth,maxHeight:"90vh",overflow:"auto",padding:"20px",border:`1px solid ${C.border}`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <h2 style={{fontSize:16,fontWeight:800,color:C.terra,margin:0}}>{type==="ADD"?"Thêm":"Sửa"} {entity}</h2>
            <button onClick={onClose} style={{background:"none",border:"none",fontSize:20,cursor:"pointer",color:C.muted}}>✕</button>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12,marginBottom:16}}>
            {entity==="khoa"&&(
              <>
                <div><label style={Lbl}>Mã khoa *</label><input style={{...Inp,width:"100%",...(type==="EDIT"&&{pointerEvents:"none",opacity:0.5})}} value={form.ma||""} onChange={e=>setForm({...form,ma:e.target.value})} disabled={type==="EDIT"} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Tên khoa *</label><input style={{...Inp,width:"100%"}} value={form.ten||""} onChange={e=>setForm({...form,ten:e.target.value})} /></div>
                <div><label style={Lbl}>Mã CSKCB</label><input style={{...Inp,width:"100%"}} value={form.ma_cskcb||""} onChange={e=>setForm({...form,ma_cskcb:e.target.value})} /></div>
                <div><label style={Lbl}>Mã loại KCB</label><input style={{...Inp,width:"100%"}} value={form.ma_loai_kcb||""} onChange={e=>setForm({...form,ma_loai_kcb:e.target.value})} /></div>
                <div><label style={Lbl}>Bàn khám</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.ban_kham??""} onChange={e=>setForm({...form,ban_kham:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Giường PĐ</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.giuong_pd??""} onChange={e=>setForm({...form,giuong_pd:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Giường 2015</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.giuong_2015??""} onChange={e=>setForm({...form,giuong_2015:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Giường TK</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.giuong_tk??""} onChange={e=>setForm({...form,giuong_tk:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Giường HSTC</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.giuong_hstc??""} onChange={e=>setForm({...form,giuong_hstc:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Giường HSCC</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.giuong_hscc??""} onChange={e=>setForm({...form,giuong_hscc:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>LDLK</label><input style={{...Inp,width:"100%"}} type="number" min="0" value={form.ldlk??""} onChange={e=>setForm({...form,ldlk:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Liên khoa</label><input style={{...Inp,width:"100%"}} value={form.lien_khoa||""} onChange={e=>setForm({...form,lien_khoa:e.target.value})} /></div>
                <div><label style={Lbl}>Đến ngày</label><input style={{...Inp,width:"100%"}} value={form.den_ngay||""} onChange={e=>setForm({...form,den_ngay:e.target.value})} /></div>
                <div><label style={Lbl}>Hiệu lực</label><select style={{...Inp,width:"100%"}} value={form.hieuluc??1} onChange={e=>setForm({...form,hieuluc:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
              </>
            )}
            {entity==="dvkt"&&(
              <>
                <div><label style={Lbl}>Loại *</label><select style={{...Inp,width:"100%"}} value={form.loai||"ttpt"} onChange={e=>setForm({...form,loai:e.target.value})}><option value="giuong">Giường</option><option value="ttpt">TT/PT</option></select></div>
                <div><label style={Lbl}>Mã CSKCB</label><input style={{...Inp,width:"100%"}} value={form.ma_cskcb||""} onChange={e=>setForm({...form,ma_cskcb:e.target.value})} /></div>
                <div><label style={Lbl}>Mã tương đương *</label><input style={{...Inp,width:"100%"}} value={form.ma_tuong_duong||""} onChange={e=>setForm({...form,ma_tuong_duong:e.target.value})} /></div>
                <div><label style={Lbl}>Tên DVKT phê duyệt *</label><input style={{...Inp,width:"100%"}} value={form.ten_dvkt_pheduyet||""} onChange={e=>setForm({...form,ten_dvkt_pheduyet:e.target.value})} /></div>
                <div><label style={Lbl}>Tên DVKT giá</label><input style={{...Inp,width:"100%"}} value={form.ten_dvkt_gia||""} onChange={e=>setForm({...form,ten_dvkt_gia:e.target.value})} /></div>
                <div><label style={Lbl}>Phân loại PTTT</label><select style={{...Inp,width:"100%"}} value={form.phan_loai_pttt??""} onChange={e=>setForm({...form,phan_loai_pttt:e.target.value?parseInt(e.target.value):null})}><option value="">--</option><option value={0}>0</option><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></select></div>
                <div><label style={Lbl}>Đơn giá</label><input style={{...Inp,width:"100%"}} type="number" value={form.don_gia??""} onChange={e=>setForm({...form,don_gia:e.target.value?parseFloat(e.target.value):null})} /></div>
                <div><label style={Lbl}>Ghi chú</label><input style={{...Inp,width:"100%"}} value={form.ghichu||""} onChange={e=>setForm({...form,ghichu:e.target.value})} /></div>
                <div><label style={Lbl}>Quyết định</label><input style={{...Inp,width:"100%"}} value={form.quyet_dinh||""} onChange={e=>setForm({...form,quyet_dinh:e.target.value})} /></div>
                <div><label style={Lbl}>STT</label><input style={{...Inp,width:"100%"}} value={form.stt||""} onChange={e=>setForm({...form,stt:e.target.value})} /></div>
                <div><label style={Lbl}>Từ ngày</label><input style={{...Inp,width:"100%"}} value={form.tungay||""} onChange={e=>setForm({...form,tungay:e.target.value})} /></div>
                <div><label style={Lbl}>Đến ngày</label><input style={{...Inp,width:"100%"}} value={form.denngay||""} onChange={e=>setForm({...form,denngay:e.target.value})} /></div>
                <div><label style={Lbl}>CSKCB CGKT</label><input style={{...Inp,width:"100%"}} value={form.cskcb_cgkt||""} onChange={e=>setForm({...form,cskcb_cgkt:e.target.value})} /></div>
                <div><label style={Lbl}>CSKCB CLS</label><input style={{...Inp,width:"100%"}} value={form.cskcb_cls||""} onChange={e=>setForm({...form,cskcb_cls:e.target.value})} /></div>
                <div><label style={Lbl}>Hiệu lực</label><select style={{...Inp,width:"100%"}} value={form.hieuluc??1} onChange={e=>setForm({...form,hieuluc:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
              </>
            )}
            {entity==="nv_yte"&&(
              <>
                <div><label style={Lbl}>CSKCB</label><input style={{...Inp,width:"100%"}} value={form.cskcb||""} onChange={e=>setForm({...form,cskcb:e.target.value})} /></div>
                <div><label style={Lbl}>Mã loại KCB</label><input style={{...Inp,width:"100%"}} value={form.ma_loai_kcb||""} onChange={e=>setForm({...form,ma_loai_kcb:e.target.value})} /></div>
                <div><label style={Lbl}>Mã khoa</label><input style={{...Inp,width:"100%"}} value={form.ma_khoa||""} onChange={e=>setForm({...form,ma_khoa:e.target.value})} /></div>
                <div><label style={Lbl}>Tên khoa</label><input style={{...Inp,width:"100%"}} value={form.ten_khoa||""} onChange={e=>setForm({...form,ten_khoa:e.target.value})} /></div>
                <div><label style={Lbl}>Mã BHXH *</label><input style={{...Inp,width:"100%"}} value={form.ma_bhxh||""} onChange={e=>setForm({...form,ma_bhxh:e.target.value})} /></div>
                <div><label style={Lbl}>Họ tên *</label><input style={{...Inp,width:"100%"}} value={form.ho_ten||""} onChange={e=>setForm({...form,ho_ten:e.target.value})} /></div>
                <div><label style={Lbl}>Giới tính</label><select style={{...Inp,width:"100%"}} value={form.gioi_tinh??1} onChange={e=>setForm({...form,gioi_tinh:parseInt(e.target.value)})}><option value={1}>Nam</option><option value={2}>Nữ</option></select></div>
                <div><label style={Lbl}>Ngày sinh</label><input style={{...Inp,width:"100%"}} type="date" value={form.ngay_sinh||""} onChange={e=>setForm({...form,ngay_sinh:e.target.value})} /></div>
                <div><label style={Lbl}>Số CCCD</label><input style={{...Inp,width:"100%"}} value={form.so_cccd||""} onChange={e=>setForm({...form,so_cccd:e.target.value})} /></div>
                <div><label style={Lbl}>Chức danh NN</label><input style={{...Inp,width:"100%"}} value={form.chucdanh_nn||""} onChange={e=>setForm({...form,chucdanh_nn:e.target.value})} /></div>
                <div><label style={Lbl}>Vị trí</label><input style={{...Inp,width:"100%"}} value={form.vi_tri||""} onChange={e=>setForm({...form,vi_tri:e.target.value})} /></div>
                <div><label style={Lbl}>Mã CCHN</label><input style={{...Inp,width:"100%"}} value={form.macchn||""} onChange={e=>setForm({...form,macchn:e.target.value})} /></div>
                <div><label style={Lbl}>Ngày cấp CCHN</label><input style={{...Inp,width:"100%"}} value={form.ngaycap_cchn||""} onChange={e=>setForm({...form,ngaycap_cchn:e.target.value})} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Nơi cấp CCHN</label><input style={{...Inp,width:"100%"}} value={form.noicap_cchn||""} onChange={e=>setForm({...form,noicap_cchn:e.target.value})} /></div>
                <div><label style={Lbl}>Phạm vi CM</label><input style={{...Inp,width:"100%"}} value={form.phamvi_cm||""} onChange={e=>setForm({...form,phamvi_cm:e.target.value})} /></div>
                <div><label style={Lbl}>Phạm vi CM BS</label><input style={{...Inp,width:"100%"}} value={form.phamvi_cmbs||""} onChange={e=>setForm({...form,phamvi_cmbs:e.target.value})} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>DVKT khác</label><input style={{...Inp,width:"100%"}} value={form.dvkt_khac||""} onChange={e=>setForm({...form,dvkt_khac:e.target.value})} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Văn bản phân công</label><input style={{...Inp,width:"100%"}} value={form.vb_phancong||""} onChange={e=>setForm({...form,vb_phancong:e.target.value})} /></div>
                <div><label style={Lbl}>TG đăng ký</label><input style={{...Inp,width:"100%"}} value={form.thoigian_dk||""} onChange={e=>setForm({...form,thoigian_dk:e.target.value})} /></div>
                <div><label style={Lbl}>TG ngày</label><input style={{...Inp,width:"100%"}} value={form.thoigian_ngay||""} onChange={e=>setForm({...form,thoigian_ngay:e.target.value})} /></div>
                <div><label style={Lbl}>TG tuần</label><input style={{...Inp,width:"100%"}} value={form.thoigian_tuan||""} onChange={e=>setForm({...form,thoigian_tuan:e.target.value})} /></div>
                <div><label style={Lbl}>CSKCB khác</label><input style={{...Inp,width:"100%"}} value={form.cskcb_khac||""} onChange={e=>setForm({...form,cskcb_khac:e.target.value})} /></div>
                <div><label style={Lbl}>CSKCB CGKT</label><input style={{...Inp,width:"100%"}} value={form.cskcb_cgkt||""} onChange={e=>setForm({...form,cskcb_cgkt:e.target.value})} /></div>
                <div><label style={Lbl}>QĐ CGKT</label><input style={{...Inp,width:"100%"}} value={form.qd_cgkt||""} onChange={e=>setForm({...form,qd_cgkt:e.target.value})} /></div>
                <div><label style={Lbl}>Từ ngày</label><input style={{...Inp,width:"100%"}} value={form.tu_ngay||""} onChange={e=>setForm({...form,tu_ngay:e.target.value})} /></div>
                <div><label style={Lbl}>Mã dân tộc</label><input style={{...Inp,width:"100%"}} value={form.ma_dantoc||""} onChange={e=>setForm({...form,ma_dantoc:e.target.value})} /></div>
                <div><label style={Lbl}>Hiệu lực</label><select style={{...Inp,width:"100%"}} value={form.hieuluc??1} onChange={e=>setForm({...form,hieuluc:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
              </>
            )}
            {entity==="benh_icd"&&(
              <>
                <div><label style={Lbl}>Mã bệnh *</label><input style={{...Inp,width:"100%",...(type==="EDIT"&&{pointerEvents:"none",opacity:0.5})}} value={form.ma||""} onChange={e=>setForm({...form,ma:e.target.value})} disabled={type==="EDIT"} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Tên bệnh *</label><input style={{...Inp,width:"100%"}} value={form.ten||""} onChange={e=>setForm({...form,ten:e.target.value})} /></div>
                <div><label style={Lbl}>ICD</label><input style={{...Inp,width:"100%"}} value={form.icd||""} onChange={e=>setForm({...form,icd:e.target.value})} /></div>
                <div><label style={Lbl}>VN Code</label><input style={{...Inp,width:"100%"}} value={form.vncode||""} onChange={e=>setForm({...form,vncode:e.target.value})} /></div>
                <div><label style={Lbl}>Bệnh thống kê</label><select style={{...Inp,width:"100%"}} value={form.benh_thong_ke??""} onChange={e=>setForm({...form,benh_thong_ke:e.target.value?parseInt(e.target.value):null})}><option value="">--</option><option value={0}>Không</option><option value={1}>Có</option></select></div>
                <div><label style={Lbl}>Bệnh BCX</label><select style={{...Inp,width:"100%"}} value={form.benh_bcx??""} onChange={e=>setForm({...form,benh_bcx:e.target.value?parseInt(e.target.value):null})}><option value="">--</option><option value={0}>Không</option><option value={1}>Có</option></select></div>
                <div><label style={Lbl}>Mã loại bệnh</label><input style={{...Inp,width:"100%"}} value={form.ma_loai_benh_ly||""} onChange={e=>setForm({...form,ma_loai_benh_ly:e.target.value})} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Tên loại bệnh</label><input style={{...Inp,width:"100%"}} value={form.ten_loai_benh_ly||""} onChange={e=>setForm({...form,ten_loai_benh_ly:e.target.value})} /></div>
                <div><label style={Lbl}>Mã nhóm bệnh</label><input style={{...Inp,width:"100%"}} value={form.ma_nhom_benh_ly||""} onChange={e=>setForm({...form,ma_nhom_benh_ly:e.target.value})} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Tên nhóm bệnh</label><input style={{...Inp,width:"100%"}} value={form.ten_nhom_benh_ly||""} onChange={e=>setForm({...form,ten_nhom_benh_ly:e.target.value})} /></div>
                <div><label style={Lbl}>Hiệu lực</label><select style={{...Inp,width:"100%"}} value={form.hieuluc??1} onChange={e=>setForm({...form,hieuluc:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
              </>
            )}
            {entity==="don_vi"&&(
              <>
                <div><label style={Lbl}>Mã *</label><input style={{...Inp,width:"100%",...(type==="EDIT"&&{pointerEvents:"none",opacity:0.5})}} value={form.ma||""} onChange={e=>setForm({...form,ma:e.target.value})} disabled={type==="EDIT"} /></div>
                <div style={{gridColumn:"1 / -1"}}><label style={Lbl}>Tên đơn vị *</label><input style={{...Inp,width:"100%"}} value={form.ten||""} onChange={e=>setForm({...form,ten:e.target.value})} /></div>
                <div><label style={Lbl}>Mã tuyến</label><input style={{...Inp,width:"100%"}} value={form.ma_tuyen_ten||""} onChange={e=>setForm({...form,ma_tuyen_ten:e.target.value})} /></div>
                <div><label style={Lbl}>Tuyến BV</label><select style={{...Inp,width:"100%"}} value={form.tuyen_bv??""} onChange={e=>setForm({...form,tuyen_bv:e.target.value?parseInt(e.target.value):null})}><option value="">--</option><option value={1}>1 - TW</option><option value={2}>2 - Tỉnh</option><option value={3}>3 - Huyện</option><option value={4}>4 - Xã</option></select></div>
                <div><label style={Lbl}>PK ĐKKV</label><select style={{...Inp,width:"100%"}} value={form.phongkham_dkkv??0} onChange={e=>setForm({...form,phongkham_dkkv:parseInt(e.target.value)})}><option value={0}>Không</option><option value={1}>Có</option></select></div>
                <div><label style={Lbl}>Cấp chuyên môn</label><input style={{...Inp,width:"100%"}} value={form.cap_chuyen_mon||""} onChange={e=>setForm({...form,cap_chuyen_mon:e.target.value})} /></div>
                <div><label style={Lbl}>Hoạt động</label><select style={{...Inp,width:"100%"}} value={form.hoatdong??1} onChange={e=>setForm({...form,hoatdong:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
                <div><label style={Lbl}>Check XML</label><select style={{...Inp,width:"100%"}} value={form.checkml??""} onChange={e=>setForm({...form,checkml:e.target.value?parseInt(e.target.value):null})}><option value="">--</option><option value={1}>Có</option><option value={0}>Không</option></select></div>
              </>
            )}
            {entity==="thiet_bi"&&(
              <>
                <div><label style={Lbl}>Tên TB *</label><input style={{...Inp,width:"100%"}} value={form.ten_tb||""} onChange={e=>setForm({...form,ten_tb:e.target.value})} /></div>
                <div><label style={Lbl}>Ký hiệu</label><input style={{...Inp,width:"100%"}} value={form.ky_hieu||""} onChange={e=>setForm({...form,ky_hieu:e.target.value})} /></div>
                <div><label style={Lbl}>Công ty SX</label><input style={{...Inp,width:"100%"}} value={form.congty_sx||""} onChange={e=>setForm({...form,congty_sx:e.target.value})} /></div>
                <div><label style={Lbl}>Nước SX</label><input style={{...Inp,width:"100%"}} value={form.nuoc_sx||""} onChange={e=>setForm({...form,nuoc_sx:e.target.value})} /></div>
                <div><label style={Lbl}>Năm SX</label><input style={{...Inp,width:"100%"}} type="number" min="1900" max="2099" value={form.nam_sx||""} onChange={e=>setForm({...form,nam_sx:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Năm SD</label><input style={{...Inp,width:"100%"}} type="number" min="1900" max="2099" value={form.nam_sd||""} onChange={e=>setForm({...form,nam_sd:e.target.value?parseInt(e.target.value):null})} /></div>
                <div><label style={Lbl}>Mã máy *</label><input style={{...Inp,width:"100%"}} value={form.ma_may||""} onChange={e=>setForm({...form,ma_may:e.target.value})} /></div>
                <div><label style={Lbl}>Số LH</label><input style={{...Inp,width:"100%"}} value={form.so_luu_hanh||""} onChange={e=>setForm({...form,so_luu_hanh:e.target.value})} /></div>
                <div><label style={Lbl}>CSKCB</label><input style={{...Inp,width:"100%"}} value={form.cskcb||""} onChange={e=>setForm({...form,cskcb:e.target.value})} /></div>
                <div><label style={Lbl}>Hiệu lực</label><select style={{...Inp,width:"100%"}} value={form.hieuluc??1} onChange={e=>setForm({...form,hieuluc:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Không hoạt động</option></select></div>
              </>
            )}
          </div>
          <div style={{display:"flex",gap:9,justifyContent:"flex-end"}}>
            <button onClick={onClose} style={{height:36,padding:"0 18px",borderRadius:9,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:13,cursor:"pointer"}}>Huỷ</button>
            <button onClick={handleSave} disabled={!isValid} style={{height:36,padding:"0 18px",borderRadius:9,border:"none",background:isValid?`linear-gradient(135deg,${C.orange},${C.terra})`:"#ccc",color:"#fff",fontWeight:700,fontSize:13,cursor:isValid?"pointer":"default"}}>{type==="ADD"?"Thêm":"Cập nhật"}</button>
          </div>
        </div>
      </div>
    );
  };

  /* ── Sidebar item ── */
  const NavBtn=({item})=>{
    const on=page===item.id;
    const canAccess=item.id!=="import"||authUser?.organization?.checkml===1;
    if(!canAccess) return null;
    return(
      <button title={collapsed?item.label:""} onClick={()=>setPage(item.id)} style={{display:"flex",alignItems:"center",gap:collapsed?0:9,padding:collapsed?"10px 0":"9px 12px",justifyContent:collapsed?"center":"flex-start",width:"100%",borderRadius:9,border:"none",cursor:"pointer",background:on?"rgba(217,119,87,0.15)":"transparent",borderLeft:on?`3px solid ${C.orange}`:"3px solid transparent",transition:"all 0.15s",marginBottom:1}}>
        <span style={{fontSize:14,opacity:on?1:0.38,flexShrink:0}}>{item.icon}</span>
        {!collapsed&&(
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flex:1,minWidth:0}}>
            <span style={{color:on?"#FAF9F6":"rgba(250,249,246,0.4)",fontSize:13,fontWeight:on?600:400,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{item.label}</span>
            {item.tag&&<span style={{fontSize:9,background:"rgba(217,119,87,0.18)",color:C.orange,padding:"1px 5px",borderRadius:4,fontWeight:700,flexShrink:0}}>{item.tag}</span>}
            {item.id==="kiemtra"&&errorStats.total>0&&<span style={{fontSize:9,background:C.redBg,color:C.red,padding:"1px 6px",borderRadius:4,fontWeight:800,flexShrink:0}}>{errorStats.total}</span>}
          </div>
        )}
      </button>
    );
  };

  const pageLabel={dashboard:"Dashboard — KPI Tổng hợp",import:"XML Import",danhsach:"Danh sách hồ sơ",kiemtra:`Kiểm tra hồ sơ — ${ruleStats.total} Rules`}[page]||NAV.flatMap(g=>g.items).find(i=>i.id===page)?.label||page;

  /* ── Fetch users for management tab ── */
  const fetchUsers=useCallback(async()=>{
    setDmUsersLoading(true);
    try{
      const r=await apiFetch(`/api/users?page=${dmUsersPage}&per_page=25`);
      const d=await r.json();setDmUsers(d);
    }catch(e){console.error("fetchUsers",e);}
    setDmUsersLoading(false);
  },[dmUsersPage,apiFetch]);

  useEffect(()=>{
    if(page==="danhmuc"){
      // Fetch dmOrgs early if admin (needed for filter dropdowns)
      if(isAdmin && !dmOrgs.length) apiFetch("/api/organizations").then(r=>r.json()).then(setDmOrgs).catch(()=>{});
      if(dmTab==="users"){
        fetchUsers();
        if(!dmRoles.length) apiFetch("/api/roles").then(r=>r.json()).then(setDmRoles).catch(()=>{});
      }
    }
  },[page,dmTab,dmUsersPage,isAdmin]);

  const handleUserSave=async()=>{
    setDmUserSaving(true);
    try{
      const isEdit=dmUserModal?.type==="EDIT";
      const url=isEdit?`/api/users/${dmUserModal.item.id}`:"/api/users";
      const method=isEdit?"PUT":"POST";
      const body={...dmUserForm};
      if(isEdit&&!body.password)delete body.password;
      if(authUser?.role!=="super_admin")delete body.dm_cskcb_id;
      const r=await apiFetch(url,{method,body:JSON.stringify(body)});
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||d.message||JSON.stringify(d.errors||{}));
      setDmUserModal(null);setDmUserForm({});fetchUsers();
    }catch(e){alert(e.message);}
    setDmUserSaving(false);
  };

  const handleUserDelete=async(id)=>{
    if(!confirm("Xác nhận xoá tài khoản này?"))return;
    try{
      const r=await apiFetch(`/api/users/${id}`,{method:"DELETE"});
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||d.message);
      fetchUsers();
    }catch(e){alert(e.message);}
  };

  /* ── Auth guard ── */
  if(authLoading) return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:C.bg,fontFamily:"sans-serif"}}>
      <div style={{textAlign:"center"}}>
        <div style={{width:48,height:48,borderRadius:12,background:`linear-gradient(135deg,${C.orange},${C.terra})`,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:22,color:"#fff",fontWeight:900,marginBottom:12}}>✚</div>
        <div style={{color:C.muted,fontSize:13}}>Đang tải...</div>
      </div>
    </div>
  );

  if(!authUser) return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:`linear-gradient(135deg,${C.dark} 0%,#2D2320 50%,${C.dark} 100%)`,fontFamily:"sans-serif"}}>
      <div style={{width:400,background:C.card,borderRadius:16,padding:"40px 36px",boxShadow:"0 25px 50px rgba(0,0,0,0.4)"}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{width:52,height:52,borderRadius:13,background:`linear-gradient(135deg,${C.orange},${C.terra})`,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:24,color:"#fff",fontWeight:900,boxShadow:`0 8px 24px ${C.orange}44`,marginBottom:12}}>✚</div>
          <div style={{fontWeight:800,fontSize:18,color:C.dark}}>VNPT CHECK XML</div>
          <div style={{color:C.orange,fontSize:10,fontWeight:700,letterSpacing:"0.12em"}}>MEDICAL MANAGEMENT</div>
        </div>
        <div style={{marginBottom:20}}>
          <div style={{fontSize:20,fontWeight:700,color:C.dark,marginBottom:4}}>Đăng nhập</div>
          <div style={{fontSize:12,color:C.muted}}>Vui lòng đăng nhập để tiếp tục</div>
        </div>
        {loginErr&&<div style={{background:C.redBg,border:`1px solid ${C.red}22`,borderRadius:8,padding:"8px 12px",marginBottom:14,fontSize:12,color:C.red,fontWeight:600}}>⚠ {loginErr}</div>}
        <div style={{marginBottom:14}}>
          <label style={{fontSize:11,fontWeight:700,color:C.muted,display:"block",marginBottom:4}}>Email</label>
          <input type="email" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="admin@checkxml.vn" style={{width:"100%",height:40,borderRadius:9,border:`1.5px solid ${C.border}`,padding:"0 12px",fontSize:13,outline:"none",boxSizing:"border-box",background:"#FDFCFB"}}/>
        </div>
        <div style={{marginBottom:22}}>
          <label style={{fontSize:11,fontWeight:700,color:C.muted,display:"block",marginBottom:4}}>Mật khẩu</label>
          <input type="password" value={loginPass} onChange={e=>setLoginPass(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="••••••" style={{width:"100%",height:40,borderRadius:9,border:`1.5px solid ${C.border}`,padding:"0 12px",fontSize:13,outline:"none",boxSizing:"border-box",background:"#FDFCFB"}}/>
        </div>
        <button onClick={handleLogin} disabled={loginLoading||!loginEmail||!loginPass} style={{width:"100%",height:42,borderRadius:10,border:"none",background:(!loginLoading&&loginEmail&&loginPass)?`linear-gradient(135deg,${C.orange},${C.terra})`:"#ccc",color:"#fff",fontWeight:700,fontSize:14,cursor:(!loginLoading&&loginEmail&&loginPass)?"pointer":"default",boxShadow:(!loginLoading&&loginEmail&&loginPass)?`0 4px 14px ${C.orange}44`:"none"}}>{loginLoading?"Đang đăng nhập...":"Đăng nhập"}</button>
      </div>
    </div>
  );

  return(
    <div style={{display:"flex",height:"100vh",background:C.bg,fontFamily:"sans-serif",overflow:"hidden"}}>

      {/* ─────────── SIDEBAR ─────────── */}
      <aside style={{width:collapsed?60:232,background:`linear-gradient(180deg,${C.dark},#211915 70%,#28201A)`,display:"flex",flexDirection:"column",transition:"width .28s cubic-bezier(.4,0,.2,1)",boxShadow:"4px 0 24px rgba(0,0,0,0.22)",flexShrink:0,zIndex:10,overflow:"hidden"}}>
        <div style={{padding:collapsed?"14px 0":"14px 16px",borderBottom:"1px solid rgba(255,255,255,0.06)",display:"flex",alignItems:"center",gap:9,justifyContent:collapsed?"center":"flex-start"}}>
          <div style={{width:34,height:34,borderRadius:9,flexShrink:0,background:`linear-gradient(135deg,${C.orange},${C.terra})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,color:"#fff",fontWeight:900,boxShadow:`0 4px 12px ${C.orange}44`}}>✚</div>
          {!collapsed&&<div><div style={{color:"#FAF9F6",fontWeight:800,fontSize:14}}>VNPT CHECK</div><div style={{color:C.orange,fontSize:9.5,fontWeight:700,letterSpacing:"0.12em"}}>XML MEDICAL</div></div>}
        </div>
        <nav style={{flex:1,overflowY:"auto",padding:"10px 7px"}}>
          {NAV.map(g=>(
            <div key={g.group} style={{marginBottom:4}}>
              {!collapsed&&<div style={{fontSize:9.5,fontWeight:800,color:"rgba(255,255,255,0.22)",letterSpacing:"0.1em",padding:"7px 10px 3px"}}>{g.group}</div>}
              {g.items.map(item=><NavBtn key={item.id} item={item}/>)}
            </div>
          ))}
        </nav>
        <div style={{padding:"8px 7px",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <button onClick={()=>setCollapsed(!collapsed)} style={{width:"100%",display:"flex",alignItems:"center",gap:collapsed?0:9,justifyContent:collapsed?"center":"flex-start",padding:collapsed?"10px 0":"9px 12px",borderRadius:9,border:"none",cursor:"pointer",background:"rgba(255,255,255,0.04)",marginBottom:5,color:"rgba(250,249,246,0.3)",fontSize:13}}>
            <span>{collapsed?"→":"←"}</span>{!collapsed&&<span>Thu gọn</span>}
          </button>
          <button onClick={handleLogout} style={{width:"100%",display:"flex",alignItems:"center",gap:collapsed?0:9,justifyContent:collapsed?"center":"flex-start",padding:collapsed?"10px 0":"9px 12px",borderRadius:9,border:"none",cursor:"pointer",background:"transparent"}}>
            <div style={{width:26,height:26,borderRadius:"50%",background:`linear-gradient(135deg,${C.orange},${C.terra})`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,fontWeight:800,flexShrink:0}}>{authUser?.name?.[0]||"U"}</div>
            {!collapsed&&<div style={{minWidth:0,overflow:"hidden"}}><div style={{color:"rgba(250,249,246,0.6)",fontSize:12,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{authUser?.name||"User"}</div><div style={{color:"rgba(250,249,246,0.25)",fontSize:10}}>Đăng xuất</div></div>}
          </button>
        </div>
      </aside>

      {/* ─────────── MAIN ─────────── */}
      <main style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <header style={{background:C.card,padding:"0 22px",display:"flex",alignItems:"center",justifyContent:"space-between",height:52,boxShadow:`0 1px 0 ${C.border}`,flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:7}}>
            <span style={{color:C.faint,fontSize:12}}>Trang chủ</span>
            <span style={{color:C.border}}>›</span>
            <span style={{color:C.terra,fontSize:12,fontWeight:700}}>{pageLabel}</span>
          </div>
          <div style={{display:"flex",gap:8}}>
            <div style={{background:`${C.orange}18`,borderRadius:8,padding:"4px 12px",fontSize:11.5,color:C.terra,fontWeight:700}}>🏥 {authUser?.organization?.ten||"—"} · {authUser?.organization?.ma_cskcb||"—"}</div>
            {errorStats.total>0&&<div style={{cursor:"pointer",background:C.redBg,borderRadius:8,padding:"4px 12px",fontSize:11.5,color:C.red,fontWeight:700}} onClick={()=>setPage("kiemtra")}>⚠ {errorStats.total} lỗi cần xử lý</div>}
            <div style={{background:`${C.green}15`,borderRadius:8,padding:"4px 12px",fontSize:11.5,color:C.green,fontWeight:700}}>● Online</div>
          </div>
        </header>

        <div style={{flex:1,overflow:"auto"}}>


          {/* ══════════════════ DASHBOARD ══════════════════ */}
          {page==="dashboard"&&(
            <div style={{padding:"16px 22px"}}>
              {/* Filters */}
              <div style={{background:C.card,borderRadius:13,padding:"13px 17px",border:`1px solid ${C.border}`,marginBottom:16}}>
                <div style={{fontSize:10,fontWeight:800,color:C.terra,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:9}}>⚙ Bộ lọc</div>
                <div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"flex-end"}}>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Năm (NAM_QT)</label>
                    <select value={fNam} onChange={e=>setFNam(e.target.value)} style={{...Inp,width:"100%"}}>
                      <option value="2025">2025</option>
                      <option value="2026">2026</option>
                    </select>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Tháng</label>
                    <SearchSelect value={fThang} onChange={setFThang} opts={["Tất cả",...Array.from({length:12},(_,i)=>String(i+1))]} map={{}} multi={false}/>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Khoa (MA_KHOA)</label>
                    <SearchSelect value={fKhoa} onChange={setFKhoa} opts={["K01","K19","K26","K27","K024849","K1415"]} map={{}} multi={true}/>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Loại KCB</label>
                    <SearchSelect value={fLoai} onChange={setFLoai} opts={["Tất cả","01","02","03"]} map={LOAI_KCB} multi={false}/>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Đối tượng</label>
                    <SearchSelect value={fDoi} onChange={setFDoi} opts={["Tất cả","1.1","1.2","2","3.3"]} map={DOI_TUONG} multi={false}/>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Kết quả ĐT</label>
                    <SearchSelect value={fKQ} onChange={setFKQ} opts={["Tất cả","1","2","3","4","5","6"]} map={KET_QUA} multi={false}/>
                  </div>
                  <div style={{flex:"0 1 140px"}}>
                    <label style={Lbl}>Nhóm bệnh</label>
                    <SearchSelect value={fBenh} onChange={setFBenh} opts={["O82","O80","E11","I10","J20","J06","K21","I46","R57","K65","D25"]} map={BENH_ICD} multi={true}/>
                  </div>
                  <button onClick={()=>{setFNam("2026");setFThang("Tất cả");setFKhoa([]);setFLoai("Tất cả");setFDoi("Tất cả");setFKQ("Tất cả");setFBenh([]);}} style={{height:34,padding:"0 12px",borderRadius:8,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>↺ Reset</button>
                </div>
                <div style={{marginTop:7,fontSize:10.5,color:C.faint}}>
                  Hiển thị <span style={{fontWeight:800,color:C.terra}}>{kpi.n}</span> / {RECORDS.length} hồ sơ
                  {kpi.n<RECORDS.length&&<span style={{marginLeft:6,background:`${C.orange}18`,color:C.terra,padding:"1px 8px",borderRadius:10,fontWeight:700}}>Đang lọc</span>}
                </div>
              </div>
              {/* KPI Row 1 — Tài chính */}
              <div style={{fontSize:10,fontWeight:800,color:C.terra,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:8,display:"flex",alignItems:"center",gap:6}}><span style={{width:3,height:14,borderRadius:2,background:`linear-gradient(${C.orange},${C.terra})`,display:"inline-block"}}/>💰 Chỉ số tài chính</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:11,marginBottom:16}}>
                <KPICard icon="🏦" label="Tổng chi phí BV"  value={vnd(kpi.tc)}     sub={`${kpi.n} hồ sơ`}                      accent={C.terra}  trend={8}/>
                <KPICard icon="🛡" label="BHYT thanh toán"  value={vnd(kpi.bhtt)}   sub={`Tỷ lệ: ${kpi.rateBH}%`}               accent={C.green}  trend={2}/>
                <KPICard icon="👤" label="BN cùng chi trả"  value={vnd(kpi.bncct)}  sub={`${100-kpi.rateBH}% tổng chi`}         accent={C.orange} trend={-1}/>
                <KPICard icon="💊" label="Chi phí thuốc"    value={vnd(kpi.thuoc)}  sub={`${pct(kpi.thuoc,kpi.tc)}% tổng`}     accent={C.deep}   trend={4}/>
                <KPICard icon="📊" label="Chi phí TB/BN"    value={vnd(kpi.avgChi)} sub="Trung bình mỗi hồ sơ"                  accent={C.purple} trend={6}/>
              </div>
              {/* KPI Row 2 — Hồ sơ */}
              <div style={{fontSize:10,fontWeight:800,color:C.terra,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:8,display:"flex",alignItems:"center",gap:6}}><span style={{width:3,height:14,borderRadius:2,background:`linear-gradient(${C.orange},${C.terra})`,display:"inline-block"}}/>🗂 Hồ sơ & Điều trị</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:11,marginBottom:16}}>
                <KPICard icon="📋" label="Tổng hồ sơ"       value={kpi.n}                sub={`${kpi.noitru} nội · ${kpi.ngoaitru} ngoại`} accent={C.orange} mini/>
                <KPICard icon="🏥" label="Nội trú (03)"      value={kpi.noitru}           sub={`${pct(kpi.noitru,kpi.n)}%`}                  accent={C.terra}  mini/>
                <KPICard icon="🚶" label="Ngoại trú (01)"    value={kpi.ngoaitru}         sub={`${pct(kpi.ngoaitru,kpi.n)}%`}                accent={C.deep}   mini/>
                <KPICard icon="⏱" label="Ngày ĐT TB"        value={`${kpi.avgNg}ng`}     sub="Nội trú"                         accent={C.amber}  mini/>
                <KPICard icon="✅" label="Tỷ lệ khỏi"       value={kpi.n>0?`${pct(kpi.khoi,kpi.n)}%`:"—"} sub={`Kết quả = 1: ${kpi.khoi} BN`} accent={C.green} mini/>
                <KPICard icon="⚠" label="Lỗi / Chờ"        value={kpi.errs+kpi.pend}    sub={`${kpi.errs} lỗi · ${kpi.pend} đang ĐT`}     accent={kpi.errs>0?C.red:C.muted} mini/>
              </div>
              {/* Charts row 1 */}
              <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:14,marginBottom:14}}>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:12}}>📉 Xu hướng 5 tháng — Số hồ sơ & Chi phí (triệu ₫)</div>
                  <ResponsiveContainer width="100%" height={155}>
                    <AreaChart data={trendData}>
                      <defs>
                        <linearGradient id="gtc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.terra} stopOpacity={0.18}/><stop offset="95%" stopColor={C.terra} stopOpacity={0}/></linearGradient>
                        <linearGradient id="gbh" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.green} stopOpacity={0.15}/><stop offset="95%" stopColor={C.green} stopOpacity={0}/></linearGradient>
                      </defs>
                      <XAxis dataKey="t" tick={{fontSize:11,fill:C.muted}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                      <Tooltip contentStyle={TTS}/>
                      <Legend wrapperStyle={{fontSize:11}}/>
                      <Area type="monotone" dataKey="tc" name="Tổng chi (tr₫)" stroke={C.terra} strokeWidth={2.5} fill="url(#gtc)" dot={{r:3}}/>
                      <Area type="monotone" dataKey="bh" name="BHYT TT (tr₫)"  stroke={C.green} strokeWidth={2.5} fill="url(#gbh)" dot={{r:3}}/>
                      <Line type="monotone" dataKey="hs" name="Số hồ sơ"         stroke={C.orange} strokeWidth={2} dot={{r:3}} strokeDasharray="5 3"/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:10}}>🏥 Kết quả điều trị</div>
                  <ResponsiveContainer width="100%" height={120}>
                    <PieChart>
                      <Pie data={kqChart} cx="50%" cy="50%" innerRadius={32} outerRadius={54} dataKey="value" paddingAngle={3}>
                        {kqChart.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                      </Pie>
                      <Tooltip contentStyle={TTS} formatter={(v,n)=>[v+" BN",n]}/>
                    </PieChart>
                  </ResponsiveContainer>
                  {kqChart.map(d=>(
                    <div key={d.name} style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                      <div style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:7,height:7,borderRadius:"50%",background:d.fill,display:"inline-block"}}/><span style={{fontSize:11,color:C.muted}}>{d.name}</span></div>
                      <span style={{fontSize:11,fontWeight:700,color:d.fill}}>{d.value} BN</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Charts row 2 */}
              <div style={{display:"grid",gridTemplateColumns:"1.2fr 1.2fr 1fr",gap:14,marginBottom:14}}>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>🦠 Top bệnh ICD-10</div>
                  <ResponsiveContainer width="100%" height={165}>
                    <BarChart data={benhChart} layout="vertical" margin={{left:5}}>
                      <XAxis type="number" tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                      <YAxis type="category" dataKey="name" tick={{fontSize:10.5,fill:C.muted}} axisLine={false} tickLine={false} width={90}/>
                      <Tooltip contentStyle={TTS}/>
                      <Bar dataKey="n" radius={[0,5,5,0]}>{benhChart.map((_,i)=><Cell key={i} fill={benhChart[i].fill}/>)}</Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>🏥 Hồ sơ theo khoa</div>
                  <ResponsiveContainer width="100%" height={165}>
                    <BarChart data={khoaChart}>
                      <XAxis dataKey="khoa" tick={{fontSize:10.5,fill:C.muted}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                      <Tooltip contentStyle={TTS}/>
                      <Bar dataKey="so" name="Hồ sơ" radius={[5,5,0,0]}>{khoaChart.map((_,i)=><Cell key={i} fill={[C.orange,C.terra,C.deep,C.amber,C.green,C.muted][i%6]}/>)}</Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`,display:"flex",flexDirection:"column",gap:12}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark}}>🛡 Cơ cấu thanh toán</div>
                  <PBar label="BHYT thanh toán" value={kpi.bhtt}  total={kpi.tc} color={C.green}  sub="T_BHTT"/>
                  <PBar label="BN cùng chi trả" value={kpi.bncct} total={kpi.tc} color={C.orange} sub="T_BNCCT"/>
                  <PBar label="Tiền thuốc"       value={kpi.thuoc} total={kpi.tc} color={C.amber}  sub="T_THUOC"/>
                  <PBar label="Vật tư y tế"      value={kpi.vtyt}  total={kpi.tc} color={C.purple} sub="T_VTYT"/>
                </div>
              </div>
              {/* Cảnh báo + Đối tượng */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>👥 Đối tượng KCB</div>
                  <ResponsiveContainer width="100%" height={120}>
                    <PieChart>
                      <Pie data={doiChart} cx="50%" cy="50%" outerRadius={50} dataKey="value" paddingAngle={3} label={({percent})=>`${(percent*100).toFixed(0)}%`} labelLine={false}>
                        {doiChart.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                      </Pie>
                      <Tooltip contentStyle={TTS} formatter={(v,n)=>[`${v} BN`,n]}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginTop:6}}>
                    {doiChart.map(d=>(
                      <div key={d.name} style={{display:"flex",alignItems:"center",gap:5}}>
                        <span style={{width:7,height:7,borderRadius:"50%",background:d.fill,display:"inline-block",flexShrink:0}}/>
                        <span style={{fontSize:10.5,color:C.muted}}>{d.name}: <b style={{color:C.dark}}>{d.value}</b></span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{background:C.card,borderRadius:13,padding:"14px 18px",border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>⚡ Cảnh báo & Hành động</div>
                  {[
                    {color:C.red,   bg:C.redBg,   icon:"🔴",title:`${kpi.errs} hồ sơ lỗi dữ liệu`,        sub:"Xem trang Kiểm tra hồ sơ để sửa"},
                    {color:C.amber, bg:C.amberBg,  icon:"🟡",title:`${kpi.pend} hồ sơ đang điều trị`,      sub:"Chưa có ngày ra viện"},
                    {color:C.blue,  bg:C.blueBg,   icon:"🔵",title:`Tỷ lệ BHYT: ${kpi.rateBH}%`,           sub:kpi.rateBH>=90?"Đạt chuẩn >90%":"Thấp hơn chuẩn 90%"},
                    {color:C.green, bg:C.greenBg,  icon:"🟢",title:`${pct(kpi.khoi,kpi.n)}% bệnh nhân khỏi`,sub:"KET_QUA_DTRI = 1"},
                  ].map((a,i)=>(
                    <div key={i} style={{display:"flex",gap:9,padding:"8px 10px",borderRadius:9,background:a.bg,marginBottom:6,alignItems:"flex-start"}}>
                      <span style={{fontSize:14,flexShrink:0}}>{a.icon}</span>
                      <div>
                        <div style={{fontSize:12,fontWeight:700,color:a.color}}>{a.title}</div>
                        <div style={{fontSize:11,color:C.muted}}>{a.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════ XML IMPORT ══════════════════ */}
          {page==="import"&&authUser?.organization?.checkml===1&&(
            <div style={{padding:"16px 22px"}}>
              <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:16}}>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {/* Dropzone */}
                  <div onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)}
                    onDrop={e=>{e.preventDefault();setDragOver(false);const f=Array.from(e.dataTransfer.files).filter(f=>f.name.endsWith(".xml"));setImportFiles(f);setImportDone(false);setImportResult(null);setImportError(null);}}
                    onClick={()=>fileRef.current?.click()}
                    style={{border:`2px dashed ${dragOver?C.orange:C.border}`,borderRadius:14,padding:"28px 22px",textAlign:"center",cursor:"pointer",background:dragOver?`${C.orange}08`:C.card,transition:"all .2s"}}>
                    <input ref={fileRef} type="file" accept=".xml" multiple style={{display:"none"}} onChange={e=>{setImportFiles(Array.from(e.target.files));setImportDone(false);setImportResult(null);setImportError(null);}}/>
                    <div style={{fontSize:36,marginBottom:9}}>{dragOver?"📂":"📁"}</div>
                    <div style={{fontSize:14,fontWeight:700,color:C.dark}}>Kéo thả file XML vào đây</div>
                    <div style={{fontSize:12,color:C.faint,marginTop:3}}>hoặc click để chọn · Định dạng không mã hoá</div>
                    <div style={{display:"flex",justifyContent:"center",gap:5,marginTop:11,flexWrap:"wrap"}}>
                      {["XML1","XML2","XML3","XML4","XML5","XML7","XML8","XML9","XML11"].map(t=>(
                        <span key={t} style={{fontSize:10,background:`${C.orange}18`,color:C.terra,padding:"2px 8px",borderRadius:10,fontWeight:700}}>{t}</span>
                      ))}
                    </div>
                  </div>
                  {/* Selected files */}
                  {importFiles.length>0&&(
                    <div style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                      <div style={{padding:"9px 14px",borderBottom:`1px solid ${C.border}`,fontSize:12,fontWeight:700,color:C.dark}}>📄 File đã chọn ({importFiles.length})</div>
                      {importFiles.map((f,i)=>(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:9,padding:"9px 14px",borderBottom:i<importFiles.length-1?`1px solid ${C.border}`:"none"}}>
                          <div style={{width:32,height:32,borderRadius:8,background:`${C.orange}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>🗂</div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontSize:12.5,fontWeight:600,color:C.dark,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.name}</div>
                            <div style={{fontSize:11,color:C.faint}}>{(f.size/1024).toFixed(0)} KB</div>
                          </div>
                          <span style={{fontSize:10,background:`${C.green}18`,color:C.green,padding:"2px 8px",borderRadius:10,fontWeight:700}}>XML</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Config */}
                  <div style={{background:C.card,borderRadius:12,padding:"13px 15px",border:`1px solid ${C.border}`}}>
                    <div style={{fontSize:12,fontWeight:800,color:C.dark,marginBottom:11}}>⚙ Cài đặt import</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9}}>
                      <div><label style={Lbl}>Mã CSKCB</label><input value={authUser?.organization?.ma_cskcb||""} disabled style={{...Inp,width:"100%",background:"#f0ede8",color:C.muted,cursor:"not-allowed"}}/></div>
                      <div><label style={Lbl}>Chu kỳ QT</label><div style={{display:"flex",gap:5}}><select value={importThangQT} onChange={e=>setImportThangQT(e.target.value)} style={{...Inp,flex:1}}><option value="">Tháng</option>{Array.from({length:12},(_,i)=>i+1).map(m=><option key={m} value={m}>Tháng {m}</option>)}</select><select value={importNamQT} onChange={e=>setImportNamQT(e.target.value)} style={{...Inp,flex:1}}>{Array.from({length:7},(_,i)=>2024+i).map(y=><option key={y} value={y}>{y}</option>)}</select></div></div>
                      <div><label style={Lbl}>Loại file</label><select style={{...Inp,width:"100%"}}><option>Không mã hoá</option><option>Mã hoá</option></select></div>
                    </div>
                    <div style={{marginTop:10,display:"flex",flexDirection:"column",gap:5}}>
                      {["Kiểm tra hồ sơ trùng trước khi nhập","Validate XML theo chuẩn BHXH 3176",`Tự động chạy ${ruleStats.total||912} rule sau khi import`].map((lbl,i)=>(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:7}}>
                          <input type="checkbox" defaultChecked style={{accentColor:C.orange}}/>
                          <label style={{fontSize:12,color:C.muted}}>{lbl}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Button */}
                  <button onClick={startImport} disabled={importing||!importFiles.length} style={{height:43,borderRadius:11,border:"none",background:importFiles.length?`linear-gradient(135deg,${C.orange},${C.terra})`:"#D4C4B5",color:"#fff",fontWeight:800,fontSize:14,cursor:importFiles.length?"pointer":"not-allowed",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:importFiles.length?`0 4px 16px ${C.orange}44`:"none",opacity:importing?.85:1}}>
                    {importing?"⏳ Đang xử lý...":importDone?(importError?"❌ Import thất bại":"✅ Import thành công!"):"⬆ Bắt đầu Import XML"}
                  </button>
                  {/* Progress */}
                  {(importing||importDone)&&(
                    <div style={{background:C.card,borderRadius:12,padding:"13px 15px",border:`1px solid ${C.border}`}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}>
                        <span style={{fontSize:12,fontWeight:700,color:C.dark}}>Tiến độ xử lý</span>
                        <span style={{fontSize:13,fontWeight:900,color:C.terra}}>{Math.round(importProg)}%</span>
                      </div>
                      <div style={{height:7,background:"#EDE0D4",borderRadius:4,overflow:"hidden",marginBottom:11}}>
                        <div style={{width:`${importProg}%`,height:"100%",background:`linear-gradient(90deg,${C.orange},${C.terra})`,borderRadius:4,transition:"width .3s"}}/>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",gap:4}}>
                        {IMPORT_STEPS.map((s,i)=>{
                          const done=i<importStep;const active=i===importStep&&importing;
                          return(
                            <div key={i} style={{display:"flex",alignItems:"center",gap:7}}>
                              <span style={{fontSize:12,flexShrink:0}}>{done?"✅":active?"⏳":"⬜"}</span>
                              <span style={{fontSize:11.5,color:done?C.green:active?C.orange:C.faint,fontWeight:done||active?600:400}}>{s}</span>
                            </div>
                          );
                        })}
                      </div>
                      {importDone&&!importError&&(
                        <div style={{marginTop:11,padding:"9px 12px",background:C.greenBg,borderRadius:9,border:`1px solid ${C.green}40`}}>
                          <div style={{fontSize:12.5,fontWeight:700,color:C.green}}>✅ Hoàn tất · {importFiles.length} file · {importResult?.so_ho_so||0} hồ sơ · {importResult?.so_loi||0} lỗi</div>
                          <div style={{fontSize:11,color:C.muted,marginTop:2}}>Đã ghi vào CSDL{importResult?.xml_types?.length?` · ${importResult.xml_types.join(', ')}`:''}{importResult?.ma_cskcb?` · CSKCB: ${importResult.ma_cskcb}`:''}</div>
                          <button onClick={()=>setPage("kiemtra")} style={{marginTop:8,height:30,padding:"0 14px",borderRadius:8,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer"}}>→ Xem kết quả kiểm tra</button>
                        </div>
                      )}
                      {importDone&&importError&&(
                        <div style={{marginTop:11,padding:"9px 12px",background:C.redBg,borderRadius:9,border:`1px solid ${C.red}40`}}>
                          <div style={{fontSize:12.5,fontWeight:700,color:C.red}}>❌ Import thất bại</div>
                          <div style={{fontSize:11,color:C.muted,marginTop:2}}>{importError}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {/* Right */}
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {/* XML structure */}
                  <div style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                    <div style={{padding:"9px 14px",borderBottom:`1px solid ${C.border}`,background:"#FDF3EC",fontSize:12,fontWeight:800,color:"#7C3413"}}>📐 Cấu trúc XML BHYT — GIAMDINHHS</div>
                    <div style={{padding:"10px 14px"}}>
                      {[
                        {tag:"XML1", name:"TONG_HOP",         desc:"Thông tin tổng hợp hồ sơ",         rules:157,req:true},
                        {tag:"XML2", name:"CHITIET_THUOC",    desc:"Chi tiết thuốc (891 dòng)",         rules:106,req:true},
                        {tag:"XML3", name:"DVKT_VTYT",        desc:"Dịch vụ kỹ thuật & vật tư",        rules:151,req:true},
                        {tag:"XML4", name:"DICHVU_CLS",       desc:"Kết quả cận lâm sàng",              rules:27, req:false},
                        {tag:"XML5", name:"DIEN_BIEN_LS",     desc:"Diễn biến lâm sàng",                rules:20, req:false},
                        {tag:"XML7", name:"GIAY_RA_VIEN",     desc:"Giấy ra viện / xuất viện",          rules:65, req:false},
                        {tag:"XML8", name:"TOM_TAT_HSBA",     desc:"Tóm tắt hồ sơ bệnh án",            rules:39, req:false},
                        {tag:"XML9", name:"GIAY_CHUNG_SINH",  desc:"Giấy chứng sinh (sản khoa)",        rules:44, req:false},
                        {tag:"XML11",name:"NGHI_VIEC_BHXH",  desc:"Nghỉ việc hưởng BHXH",              rules:49, req:false},
                      ].map(x=>(
                        <div key={x.tag} style={{display:"flex",alignItems:"center",gap:8,padding:"5px 0",borderBottom:`1px solid ${C.border}`}}>
                          <span style={{fontSize:9.5,background:x.req?`${C.orange}20`:`${C.muted}20`,color:x.req?C.terra:C.muted,padding:"2px 6px",borderRadius:5,fontWeight:700,flexShrink:0}}>{x.tag}</span>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontSize:11.5,fontWeight:700,color:C.dark}}>{x.name}</div>
                            <div style={{fontSize:10.5,color:C.faint}}>{x.desc}</div>
                          </div>
                          <span style={{fontSize:10,color:C.orange,fontWeight:700,flexShrink:0}}>{x.rules} rules</span>
                          {x.req&&<span style={{fontSize:9,color:C.red,fontWeight:700,flexShrink:0}}>Bắt buộc</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* History */}
                  <div style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                    <div style={{padding:"9px 14px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between"}}>
                      <span style={{fontSize:12,fontWeight:800,color:C.dark}}>🕐 Lịch sử Import</span>
                    </div>
                    {IMPORT_HISTORY.map((h,i)=>{
                      const st=h.loi===0&&h.ok?{bg:C.greenBg,color:C.green,icon:"✅",lbl:"Thành công"}:h.loi>0?{bg:C.amberBg,color:C.amber,icon:"⚠️",lbl:`${h.loi} lỗi`}:{bg:C.redBg,color:C.red,icon:"❌",lbl:"Thất bại"};
                      return(
                        <div key={h.id} style={{padding:"9px 14px",borderBottom:i<IMPORT_HISTORY.length-1?`1px solid ${C.border}`:"none",display:"flex",alignItems:"flex-start",gap:9}}>
                          <span style={{fontSize:16,flexShrink:0,marginTop:1}}>{st.icon}</span>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontSize:11.5,fontWeight:600,color:C.dark,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.file}</div>
                            <div style={{fontSize:10.5,color:C.faint,marginTop:1}}>{h.ngay} · {h.size} · {h.soHS} hồ sơ</div>
                            <div style={{display:"flex",gap:4,marginTop:4,flexWrap:"wrap"}}>
                              {h.xmlTypes.map(t=><span key={t} style={{fontSize:9,background:`${C.orange}15`,color:C.terra,padding:"1px 5px",borderRadius:4,fontWeight:700}}>{t}</span>)}
                            </div>
                          </div>
                          <span style={{fontSize:10.5,fontWeight:700,color:st.color,background:st.bg,padding:"2px 8px",borderRadius:10,flexShrink:0}}>{st.lbl}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
          {page==="import"&&authUser?.organization?.checkml!==1&&(
            <div style={{padding:"16px 22px",textAlign:"center"}}>
              <div style={{padding:"32px 22px",background:C.redBg,borderRadius:12,border:`1px solid ${C.red}40`}}>
                <div style={{fontSize:16,marginBottom:9}}>🔒</div>
                <div style={{fontSize:14,fontWeight:700,color:C.red}}>Bạn không có quyền truy cập</div>
                <div style={{fontSize:12,color:C.muted,marginTop:5}}>Chỉ có khách hàng với dịch vụ XML Import mới có thể truy cập tính năng này. Vui lòng liên hệ quản trị viên để được bật quyền.</div>
              </div>
            </div>
          )}

          {/* ══════════════════ DANH SÁCH HỒ SƠ ══════════════════ */}
          {page==="danhsach"&&(()=>{
            const curData = xmlTab==="xml1" ? hoSoData : xmlTabData;
            const curLoading = xmlTab==="xml1" ? hoSoLoading : xmlTabLoading;
            const curPage = xmlTab==="xml1" ? hoSoPage : xmlTabPage;
            const setCurPage = xmlTab==="xml1" ? setHoSoPage : setXmlTabPage;
            const cfg = XML_COL_CFG[xmlTab];
            return (
            <div style={{padding:"16px 22px"}}>
              {/* Filter bar */}
              <div style={{background:C.card,borderRadius:12,padding:"12px 15px",border:`1px solid ${C.border}`,marginBottom:13}}>
                <div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"flex-end"}}>
                  {[
                    {lbl:"Tìm kiếm",   el:<input value={lSearch} onChange={e=>handleSearchChange(e.target.value)} placeholder={xmlTab==="xml1"?"Mã BN, họ tên...":"Mã liên kết..."} style={{...Inp,width:190}}/>},
                    ...(isSA?[{lbl:"Đơn vị",     el:<select value={lCskcb} onChange={e=>{setLCskcb(e.target.value);setHoSoPage(1);setXmlTabPage(1);}} style={{...Inp,width:210}}><option value="">-- Chọn đơn vị --</option>{(hoSoFiltersData?.dm_cskcb||[]).map(r=><option key={r.ma} value={r.ma}>{r.ma} — {r.ten}</option>)}</select>}]:[]),
                    ...(xmlTab==="xml1"?[
                      {lbl:"Loại KCB",    el:<select value={lLoaiKCB} onChange={e=>{setLLoaiKCB(e.target.value);setHoSoPage(1);}} style={{...Inp,width:180}}><option value="">Tất cả</option>{(hoSoFiltersData?.dm_loai_kcb||[]).map(r=><option key={r.ma} value={r.ma}>{r.ten}</option>)}</select>},
                      {lbl:"Đối tượng",   el:<select value={lDoiTuong} onChange={e=>{setLDoiTuong(e.target.value);setHoSoPage(1);}} style={{...Inp,width:180}}><option value="">Tất cả</option>{(hoSoFiltersData?.dm_doi_tuong||[]).map(r=><option key={r.ma} value={r.ma}>{r.ma} — {r.ten}</option>)}</select>},
                      {lbl:"KQ điều trị", el:<select value={lKetQua} onChange={e=>{setLKetQua(e.target.value);setHoSoPage(1);}} style={{...Inp,width:130}}><option value="">Tất cả</option>{Object.entries(KET_QUA).map(([k,v])=><option key={k} value={k}>{k} — {v}</option>)}</select>},
                    ]:[]),
                    {lbl:"Chu kỳ QT",  el:<div style={{display:"flex",gap:4}}><select value={lThang} onChange={e=>{setLThang(e.target.value);setHoSoPage(1);setXmlTabPage(1);}} style={{...Inp,width:70}}><option value="">Tháng</option>{(hoSoFiltersData?.thang_qt||[]).map(m=><option key={m} value={m}>T{m}</option>)}</select><select value={lNam} onChange={e=>{setLNam(e.target.value);setHoSoPage(1);setXmlTabPage(1);}} style={{...Inp,width:80}}><option value="">Năm</option>{(hoSoFiltersData?.nam_qt||[]).map(y=><option key={y} value={y}>{y}</option>)}</select></div>},
                  ].map(f=><div key={f.lbl}><label style={Lbl}>{f.lbl}</label>{f.el}</div>)}
                  <div style={{display:"flex",gap:7,paddingBottom:1}}>
                    <button onClick={()=>{setLSearch("");setDebouncedSearch("");setLCskcb("");setLLoaiKCB("");setLDoiTuong("");setLKetQua("");setLThang("");setLNam("");setHoSoPage(1);setXmlTabPage(1);}} style={{height:34,padding:"0 11px",borderRadius:8,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>↺ Reset</button>
                    <button onClick={()=>setPage("kiemtra")} style={{height:34,padding:"0 14px",borderRadius:8,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",boxShadow:`0 3px 10px ${C.orange}44`}}>Kiểm tra DL</button>
                  </div>
                </div>
              </div>
              {/* Tab bar */}
              <div style={{background:C.card,borderRadius:"12px 12px 0 0",border:`1px solid ${C.border}`,borderBottom:"none",display:"flex",overflowX:"auto",gap:0}}>
                {XML_TABS.map(t=>(
                  <button key={t.id} onClick={()=>{setXmlTab(t.id);setXmlTabPage(1);setHovRow(null);}} style={{padding:"10px 16px",border:"none",borderBottom:xmlTab===t.id?`2.5px solid ${C.terra}`:"2.5px solid transparent",background:"transparent",cursor:"pointer",color:xmlTab===t.id?C.terra:C.muted,fontWeight:xmlTab===t.id?700:500,fontSize:12.5,whiteSpace:"nowrap",marginBottom:-1,transition:"all .15s"}}>{t.label}</button>
                ))}
              </div>
              {/* Table */}
              <div style={{background:C.card,borderRadius:"0 0 12px 12px",border:`1px solid ${C.border}`,overflow:"hidden"}}>
                <div style={{display:"flex",justifyContent:"space-between",padding:"9px 15px",borderBottom:`1px solid ${C.border}`}}>
                  <span style={{fontSize:12.5,color:C.muted,fontWeight:600}}>
                    <span style={{color:C.terra,fontWeight:800}}>{curData.total||0}</span> bản ghi
                    {curLoading&&<span style={{marginLeft:8,color:C.faint,fontSize:11}}>Đang tải...</span>}
                  </span>
                  <select value={hoSoPerPage} onChange={e=>{setHoSoPerPage(+e.target.value);setHoSoPage(1);setXmlTabPage(1);}} style={{...Inp,width:60,height:28,padding:"0 6px",fontSize:11.5}}>
                    <option value={25}>25</option><option value={50}>50</option><option value={100}>100</option>
                  </select>
                </div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12.5}}>
                    <thead><tr style={{background:"#FDF3EC"}}>
                      {(xmlTab==="xml1"?["TT","Mã BN","Họ và tên","Mã thẻ BHYT","Bệnh chính","Loại KCB","Đối tượng","Ngày vào","Ngày ra","Số ngày","Tổng chi BV","BHYT TT","KQ ĐT"]:cfg.headers).map(h=>(
                        <th key={h} style={{padding:"8px 11px",textAlign:"left",color:"#7C3413",fontWeight:700,fontSize:10.5,letterSpacing:"0.04em",textTransform:"uppercase",borderBottom:`2px solid #EDD9C8`,whiteSpace:"nowrap"}}>{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {curLoading&&!curData.data.length?(
                        <tr><td colSpan={99} style={{textAlign:"center",padding:40,color:C.muted}}>Đang tải dữ liệu...</td></tr>
                      ):!curData.data.length?(
                        <tr><td colSpan={99} style={{textAlign:"center",padding:40,color:C.muted}}>{isSA&&!lCskcb?"Vui lòng chọn đơn vị để xem danh sách hồ sơ":"Không có dữ liệu"}</td></tr>
                      ):xmlTab==="xml1"?hoSoData.data.map((row,i)=>{
                        const st=STATUS_CFG[row.status]||STATUS_CFG.done;
                        return(
                          <tr key={row.id} onMouseEnter={()=>setHovRow(i)} onMouseLeave={()=>setHovRow(null)} style={{background:hovRow===i?"#FDF3EC":i%2===0?C.card:"#FBF7F2",transition:"background .12s",cursor:"pointer"}}>
                            <td style={TdS}>
                              <span style={{display:"inline-flex",alignItems:"center",gap:4,background:st.bg,color:st.color,padding:"2px 9px",borderRadius:20,fontSize:10.5,fontWeight:700}}>
                                <span style={{width:5,height:5,borderRadius:"50%",background:st.dot,display:"inline-block"}}/>
                                {st.label}
                              </span>
                            </td>
                            <td style={{...TdS,fontWeight:800,color:C.terra}}>{row.MA_BN||"—"}</td>
                            <td style={{...TdS,fontWeight:600,color:C.dark}}>{row.HO_TEN||"—"}</td>
                            <td style={{...TdS,color:C.muted,fontSize:11}}>{row.MA_THE_BHYT||"—"}</td>
                            <td style={TdS}>{row.MA_BENH_CHINH?<span style={{background:`${C.orange}14`,color:C.terra,padding:"2px 7px",borderRadius:7,fontSize:11,fontWeight:700}}>{row.MA_BENH_CHINH}</span>:"—"}</td>
                            <td style={TdS}><span style={{background:row.MA_LOAI_KCB==="03"||row.MA_LOAI_KCB==="3"?"#FDF3EC":"#F0FDF4",color:row.MA_LOAI_KCB==="03"||row.MA_LOAI_KCB==="3"?"#9A3412":"#14532D",padding:"2px 7px",borderRadius:10,fontSize:11,fontWeight:700}}>{lkp(hoSoFiltersData?.dm_loai_kcb,row.MA_LOAI_KCB)}</span></td>
                            <td style={{...TdS,fontSize:11}}>{lkp(hoSoFiltersData?.dm_doi_tuong,row.MA_DOITUONG_KCB)}</td>
                            <td style={TdS}>{fmtDate(row.NGAY_VAO)}</td>
                            <td style={TdS}>{fmtDate(row.NGAY_RA)}</td>
                            <td style={{...TdS,textAlign:"center",fontWeight:700,color:(row.SO_NGAY_DTRI||0)>7?C.terra:"#44403C"}}>{row.SO_NGAY_DTRI??0}</td>
                            <td style={{...TdS,fontWeight:800}}>{vnd(row.T_TONGCHI_BV)}</td>
                            <td style={{...TdS,color:C.orange,fontWeight:700}}>{vnd(row.T_BHTT)}</td>
                            <td style={TdS}><span style={{background:`${C.green}18`,color:C.green,fontSize:11,fontWeight:700,padding:"2px 7px",borderRadius:10}}>{KET_QUA[row.KET_QUA_DTRI]||row.KET_QUA_DTRI||"—"}</span></td>
                          </tr>
                        );
                      }):xmlTabData.data.map((row,i)=>(
                        <tr key={row.id||i} onMouseEnter={()=>setHovRow(i)} onMouseLeave={()=>setHovRow(null)} style={{background:hovRow===i?"#FDF3EC":i%2===0?C.card:"#FBF7F2",transition:"background .12s"}}>
                          {cfg.fields.map((f,fi)=><td key={fi} style={{...TdS,...(fi===0?{fontWeight:700,color:C.terra}:{})}}>{row[f]!=null?String(row[f]):"—"}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {curData.last_page>1&&(
                  <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:8,padding:"10px 15px",borderTop:`1px solid ${C.border}`}}>
                    <button disabled={curPage<=1} onClick={()=>setCurPage(p=>p-1)} style={{height:30,padding:"0 12px",borderRadius:7,border:`1px solid ${C.border}`,background:curPage<=1?"#f5f5f5":C.card,color:curPage<=1?C.faint:C.dark,fontSize:12,fontWeight:600,cursor:curPage<=1?"default":"pointer"}}>← Trước</button>
                    <span style={{fontSize:12,color:C.muted,fontWeight:600}}>Trang {curPage} / {curData.last_page}</span>
                    <button disabled={curPage>=curData.last_page} onClick={()=>setCurPage(p=>p+1)} style={{height:30,padding:"0 12px",borderRadius:7,border:`1px solid ${C.border}`,background:curPage>=curData.last_page?"#f5f5f5":C.card,color:curPage>=curData.last_page?C.faint:C.dark,fontSize:12,fontWeight:600,cursor:curPage>=curData.last_page?"default":"pointer"}}>Sau →</button>
                  </div>
                )}
              </div>
            </div>
            );})()}

          {/* ══════════════════ KIỂM TRA HỒ SƠ ══════════════════ */}
          {page==="kiemtra"&&(
            <div style={{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"}}>
              {/* Sub-header */}
              <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"0 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
                <div style={{display:"flex"}}>
                  {[{id:"tongquan",lbl:"📊 Tổng quan"},{id:"chitiet",lbl:"🔍 Chi tiết lỗi"},{id:"rules",lbl:`📋 Danh sách rule (${ruleStats.total})`}].map(t=>(
                    <button key={t.id} onClick={()=>setKtTab(t.id)} style={{padding:"11px 18px",border:"none",borderBottom:ktTab===t.id?`2.5px solid ${C.terra}`:"2.5px solid transparent",background:"transparent",cursor:"pointer",color:ktTab===t.id?C.terra:C.muted,fontWeight:ktTab===t.id?700:500,fontSize:13,marginBottom:-1}}>{t.lbl}</button>
                  ))}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8,paddingRight:4}}>
                  {/* Mode selector */}
                  <div style={{display:"flex",background:"#F0E8DF",borderRadius:8,padding:3,gap:1}}>
                    {[{id:"nhap",lbl:"Nhập/Duyệt",n:modeCounts.nhap},{id:"sau",lbl:"Sau XML",n:modeCounts.sau},{id:"his",lbl:"HIS không giường",n:modeCounts.his}].map(m=>(
                      <button key={m.id} onClick={()=>{setKtMode(m.id);setRPage(1);}} style={{padding:"5px 11px",borderRadius:6,border:"none",cursor:"pointer",background:ktMode===m.id?C.card:"transparent",color:ktMode===m.id?C.terra:C.muted,fontWeight:ktMode===m.id?700:500,fontSize:11.5,boxShadow:ktMode===m.id?"0 1px 4px rgba(0,0,0,0.1)":undefined}}>
                        {m.lbl} <span style={{fontSize:9.5,opacity:0.65}}>({m.n})</span>
                      </button>
                    ))}
                  </div>
                  <span style={{fontSize:11.5,color:C.faint}}><b style={{color:C.red}}>{filtErrors.length}</b> lỗi · <b style={{color:C.orange}}>{ruleStats.total}</b> rules</span>
                </div>
              </div>

              <div style={{flex:1,overflow:"auto",padding:"15px 22px"}}>

              {/* ── Tổng quan ── */}
              {ktTab==="tongquan"&&(
                <div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:11,marginBottom:18}}>
                    {[
                      {icon:"📐",lbl:"Rule áp dụng",    val:ruleStats.total,  sub:`/ ${ruleStats.total} tổng`,          acc:C.orange},
                      {icon:"❌",lbl:"Lỗi phát hiện",   val:errorStats.total,sub:`${errorStats.ho_so_count} hồ sơ`,acc:C.red},
                      {icon:"⬜",lbl:"Trống/Bắt buộc",  val:errorStats.by_category?.blank||0,     sub:"Ưu tiên sửa trước",acc:C.red},
                      {icon:"🔤",lbl:"Sai định dạng",    val:errorStats.by_category?.format||0,    sub:"Format ngày/số",    acc:C.amber},
                      {icon:"⚙", lbl:"Logic nghiệp vụ", val:errorStats.by_category?.logic||0,     sub:"Kiểm tra tính toán", acc:C.purple},
                      {icon:"🔁",lbl:"Trùng/Không hợp lệ",val:(errorStats.by_category?.duplicate||0)+(errorStats.by_category?.invalid||0)+(errorStats.by_category?.lookup||0),sub:"STT/danh mục",acc:C.terra},
                    ].map(k=>(
                      <div key={k.lbl} style={{background:C.card,borderRadius:12,padding:"11px 13px",border:`1px solid ${C.border}`,boxShadow:"0 2px 8px rgba(180,120,80,0.07)"}}>
                        <div style={{width:31,height:31,borderRadius:8,background:k.acc+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,marginBottom:6}}>{k.icon}</div>
                        <div style={{fontSize:9.5,fontWeight:700,color:C.faint,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:2}}>{k.lbl}</div>
                        <div style={{fontSize:22,fontWeight:900,color:k.acc,lineHeight:1}}>{k.val}</div>
                        <div style={{fontSize:10.5,color:C.muted,marginTop:2}}>{k.sub}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1.6fr 1fr 1fr",gap:13,marginBottom:14}}>
                    <div style={{background:C.card,borderRadius:13,padding:"13px 17px",border:`1px solid ${C.border}`}}>
                      <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>📁 Rule theo XML ({ktMode==="nhap"?"Nhập/Duyệt":ktMode==="sau"?"Sau XML":"HIS"})</div>
                      <ResponsiveContainer width="100%" height={155}>
                        <BarChart data={xmlRuleChart} margin={{left:-10}}>
                          <XAxis dataKey="xml" tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                          <YAxis tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                          <Tooltip contentStyle={TTS}/>
                          <Bar dataKey="n" name="Rule" radius={[5,5,0,0]}>{xmlRuleChart.map((d,i)=><Cell key={i} fill={d.fill}/>)}</Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={{background:C.card,borderRadius:13,padding:"13px 17px",border:`1px solid ${C.border}`}}>
                      <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:10}}>🏷 Loại rule</div>
                      <ResponsiveContainer width="100%" height={120}>
                        <PieChart>
                          <Pie data={catRuleChart} cx="50%" cy="50%" innerRadius={28} outerRadius={52} dataKey="n" paddingAngle={2}>
                            {catRuleChart.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                          </Pie>
                          <Tooltip contentStyle={TTS} formatter={(v,n)=>[v+" rules",n]}/>
                        </PieChart>
                      </ResponsiveContainer>
                      {catRuleChart.slice(0,4).map(d=>(
                        <div key={d.name} style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                          <div style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:6,height:6,borderRadius:"50%",background:d.fill,display:"inline-block"}}/><span style={{fontSize:10.5,color:C.muted}}>{d.name}</span></div>
                          <span style={{fontSize:11,fontWeight:700,color:d.fill}}>{d.n}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{background:C.card,borderRadius:13,padding:"13px 17px",border:`1px solid ${C.border}`}}>
                      <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:10}}>⚠ Lỗi theo XML</div>
                      <ResponsiveContainer width="100%" height={120}>
                        <BarChart data={errXMLChart} layout="vertical" margin={{left:5}}>
                          <XAxis type="number" tick={{fontSize:10,fill:C.muted}} axisLine={false} tickLine={false}/>
                          <YAxis type="category" dataKey="xml" tick={{fontSize:11,fill:C.muted}} axisLine={false} tickLine={false} width={38}/>
                          <Tooltip contentStyle={TTS}/>
                          <Bar dataKey="n" radius={[0,5,5,0]}>{errXMLChart.map((d,i)=><Cell key={i} fill={d.fill}/>)}</Bar>
                        </BarChart>
                      </ResponsiveContainer>
                      <div style={{marginTop:7,padding:"7px 10px",background:C.redBg,borderRadius:8,fontSize:11.5,color:C.red,fontWeight:700}}>
                        {errorStats.total} lỗi · {errorStats.ho_so_count} hồ sơ cần sửa
                      </div>
                    </div>
                  </div>
                  {/* Category tiles */}
                  <div style={{background:C.card,borderRadius:13,padding:"13px 17px",border:`1px solid ${C.border}`}}>
                    <div style={{fontSize:11.5,fontWeight:800,color:C.dark,marginBottom:11}}>📊 Phân loại {ruleStats.total} rule (click để xem)</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9}}>
                      {Object.entries(CAT_CFG).map(([key,cfg])=>{
                        const active=ruleStats.by_category?.[key]||0;
                        return(
                          <div key={key} onClick={()=>{setRCat(rCat===key?"Tất cả":key);setKtTab("rules");}}
                            style={{background:cfg.bg,borderRadius:10,padding:"10px 13px",border:`1.5px solid ${rCat===key?cfg.color:cfg.color+"30"}`,cursor:"pointer",transition:"transform .1s",transform:rCat===key?"scale(1.02)":"scale(1)"}}>
                            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                              <span style={{fontSize:18}}>{cfg.icon}</span>
                              <span style={{fontSize:19,fontWeight:900,color:cfg.color}}>{active}</span>
                            </div>
                            <div style={{fontSize:11.5,fontWeight:700,color:cfg.color}}>{cfg.label}</div>
                            <div style={{fontSize:10,color:C.faint,marginTop:1}}>{active} đang áp dụng</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Chi tiết lỗi ── */}
              {ktTab==="chitiet"&&(
                <div style={{display:"flex",gap:13}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{background:C.card,borderRadius:12,padding:"11px 14px",border:`1px solid ${C.border}`,marginBottom:11}}>
                      <div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"flex-end"}}>
                        <div style={{flex:"2 1 160px"}}><label style={Lbl}>Mã lần khám / Tên BN</label><input value={eBN} onChange={e=>{setEBN(e.target.value);setErrPage(1);}} placeholder="Tìm hồ sơ..." style={{...Inp,width:"100%"}}/></div>
                        <div style={{flex:"0 1 105px"}}><label style={Lbl}>Loại XML</label>
                          <select value={eXML} onChange={e=>{setEXML(e.target.value);setErrPage(1);}} style={{...Inp,width:"100%"}}>
                            <option>Tất cả</option>{Object.keys(XML_META).map(x=><option key={x}>{x}</option>)}
                          </select>
                        </div>
                        <div style={{flex:"0 1 160px"}}><label style={Lbl}>Loại lỗi</label>
                          <select value={eCat} onChange={e=>{setECat(e.target.value);setErrPage(1);}} style={{...Inp,width:"100%"}}>
                            <option>Tất cả</option>{Object.entries(CAT_CFG).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
                          </select>
                        </div>
                        <div style={{display:"flex",gap:6,paddingBottom:1}}>
                          <button onClick={()=>{setEBN("");setEXML("Tất cả");setECat("Tất cả");setSelErr(null);setErrPage(1);}} style={{height:34,padding:"0 11px",borderRadius:8,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>↺</button>
                          <button style={{height:34,padding:"0 12px",borderRadius:8,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",boxShadow:`0 3px 10px ${C.orange}44`}}>▶ Chạy lại</button>
                          <button style={{height:34,padding:"0 11px",borderRadius:8,border:`1.5px solid ${C.border}`,background:C.card,color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>📥 Xuất</button>
                        </div>
                      </div>
                      <div style={{display:"flex",gap:5,marginTop:9,flexWrap:"wrap"}}>
                        {["Tất cả",...Object.keys(CAT_CFG)].map(key=>{
                          const cfg=key==="Tất cả"?{label:"Tất cả",color:C.muted,bg:"#F5F0EA",icon:"•"}:CAT_CFG[key];
                          const cnt=key==="Tất cả"?errorStats.total:(errorStats.by_category?.[key]||0);
                          return(<button key={key} onClick={()=>{setECat(key);setErrPage(1);}} style={{padding:"3px 9px",borderRadius:10,border:`1.5px solid ${eCat===key?cfg.color:C.border}`,background:eCat===key?cfg.bg:"transparent",color:eCat===key?cfg.color:C.muted,fontSize:10.5,fontWeight:eCat===key?700:500,cursor:"pointer"}}>{cfg.icon} {cfg.label} ({cnt})</button>);
                        })}
                      </div>
                    </div>
                    <div style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                      <div style={{display:"flex",justifyContent:"space-between",padding:"8px 13px",borderBottom:`1px solid ${C.border}`,background:"#FDF8F4"}}>
                        <span style={{fontSize:12.5,fontWeight:600,color:C.muted}}><span style={{color:C.red,fontWeight:800}}>{errorsData.total}</span> lỗi</span>
                        <span style={{fontSize:11,color:C.faint}}>Click dòng để xem chi tiết →</span>
                      </div>
                      <div style={{overflowX:"auto"}}>
                        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12.5}}>
                          <thead><tr style={{background:"#FDF3EC"}}>
                            {["#","Mã LK","Bệnh nhân","XML","STT Rule","Trường","Loại lỗi","Giá trị","Hướng sửa"].map(h=>(
                              <th key={h} style={{padding:"8px 10px",textAlign:"left",color:"#7C3413",fontWeight:700,fontSize:10,letterSpacing:"0.04em",textTransform:"uppercase",borderBottom:`2px solid #EDD9C8`,whiteSpace:"nowrap"}}>{h}</th>
                            ))}
                          </tr></thead>
                          <tbody>
                            {errorsLoading?<tr><td colSpan={9} style={{padding:30,textAlign:"center",color:C.faint}}>Đang tải...</td></tr>:
                            filtErrors.length===0?<tr><td colSpan={9} style={{padding:30,textAlign:"center",color:C.faint}}>Không có lỗi nào</td></tr>:
                            filtErrors.map((e,i)=>{
                              const cfg=CAT_CFG[e.loai_loi]||CAT_CFG.other;
                              const isSel=selErr?.id===e.id;
                              return(
                                <tr key={e.id||i} onClick={()=>setSelErr(isSel?null:e)} style={{background:isSel?"#FDE8D8":i%2===0?C.card:"#FBF7F2",cursor:"pointer",transition:"background .1s"}}>
                                  <td style={{...TdS,color:C.faint,fontSize:11}}>{(errPage-1)*PAGE_SZ+i+1}</td>
                                  <td style={{...TdS,fontWeight:700,color:C.terra,fontSize:11.5}}>{e.ma_lk||e.ma_bn}</td>
                                  <td style={{...TdS,fontWeight:600,maxWidth:120,overflow:"hidden",textOverflow:"ellipsis"}}>{e.ho_ten}</td>
                                  <td style={TdS}><span style={{background:(XML_META[e.xml_type]?.color||C.muted)+"18",color:XML_META[e.xml_type]?.color||C.muted,padding:"2px 7px",borderRadius:6,fontSize:10.5,fontWeight:700}}>{XML_META[e.xml_type]?.icon} {e.xml_type}</span></td>
                                  <td style={{...TdS,textAlign:"center",fontWeight:700,color:C.muted,fontSize:11}}>{e.rule_stt}</td>
                                  <td style={{...TdS,fontFamily:"monospace",fontSize:10.5,color:C.blue}}>{e.ten_truong}</td>
                                  <td style={TdS}><span style={{display:"inline-flex",alignItems:"center",gap:3,background:cfg.bg,color:cfg.color,padding:"2px 7px",borderRadius:9,fontSize:10.5,fontWeight:700}}>{cfg.icon} {cfg.label}</span></td>
                                  <td style={{...TdS,fontFamily:"monospace",fontSize:11,color:e.gia_tri?C.blue:C.faint}}>{e.gia_tri||"(trống)"}</td>
                                  <td style={{...TdS,fontSize:11.5,color:C.green,maxWidth:150,whiteSpace:"normal"}}>{e.huong_sua}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      {errTotalPages>1&&<div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:6,padding:"10px 0"}}>
                        <button onClick={()=>setErrPage(p=>Math.max(1,p-1))} disabled={errPage<=1} style={{padding:"4px 10px",borderRadius:6,border:`1px solid ${C.border}`,background:C.card,color:C.muted,cursor:errPage<=1?"default":"pointer",opacity:errPage<=1?.4:1,fontSize:12}}>‹</button>
                        <span style={{fontSize:11.5,color:C.muted}}>Trang {errPage}/{errTotalPages}</span>
                        <button onClick={()=>setErrPage(p=>Math.min(errTotalPages,p+1))} disabled={errPage>=errTotalPages} style={{padding:"4px 10px",borderRadius:6,border:`1px solid ${C.border}`,background:C.card,color:C.muted,cursor:errPage>=errTotalPages?"default":"pointer",opacity:errPage>=errTotalPages?.4:1,fontSize:12}}>›</button>
                      </div>}
                    </div>
                  </div>
                  {/* Detail panel */}
                  {selErr&&(
                    <div style={{width:262,flexShrink:0,background:C.card,borderRadius:12,border:`1px solid ${C.border}`,display:"flex",flexDirection:"column",overflow:"hidden"}}>
                      <div style={{background:`linear-gradient(135deg,${C.terra},${C.deep})`,padding:"13px 15px"}}>
                        <div style={{display:"flex",justifyContent:"space-between"}}>
                          <div style={{color:"rgba(255,255,255,0.65)",fontSize:9.5,fontWeight:700,letterSpacing:"0.08em"}}>CHI TIẾT LỖI</div>
                          <button onClick={()=>setSelErr(null)} style={{background:"rgba(255,255,255,0.2)",border:"none",borderRadius:5,width:21,height:21,cursor:"pointer",color:"#fff",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>×</button>
                        </div>
                        <div style={{color:"#fff",fontWeight:800,fontSize:13,marginTop:3}}>{selErr.ma_lk||selErr.ma_bn}</div>
                        <div style={{color:"rgba(255,255,255,0.75)",fontSize:11.5,marginTop:1}}>{selErr.ho_ten}</div>
                      </div>
                      <div style={{flex:1,padding:"12px 14px",overflowY:"auto",display:"flex",flexDirection:"column",gap:8}}>
                        {[["XML",selErr.xml_type],["STT Rule",selErr.rule_stt],["Trường",selErr.ten_truong],["Loại lỗi",CAT_CFG[selErr.loai_loi]?.label],["Giá trị",selErr.gia_tri||"(trống)"]].map(([k,v])=>(
                          <div key={k} style={{background:"#FBF7F2",borderRadius:8,padding:"7px 9px"}}>
                            <div style={{fontSize:9.5,fontWeight:700,color:C.faint,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:2}}>{k}</div>
                            <div style={{fontSize:12.5,fontWeight:600,color:C.dark}}>{String(v)}</div>
                          </div>
                        ))}
                        <div style={{background:C.redBg,borderRadius:8,padding:"9px 11px",border:`1px solid ${C.red}30`}}>
                          <div style={{fontSize:9.5,fontWeight:700,color:C.red,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:4}}>⚠ Mô tả vi phạm</div>
                          <div style={{fontSize:12,color:C.dark,lineHeight:1.55}}>{selErr.ten_truong}</div>
                        </div>
                        <div style={{background:C.greenBg,borderRadius:8,padding:"9px 11px",border:`1px solid ${C.green}30`}}>
                          <div style={{fontSize:9.5,fontWeight:700,color:C.green,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:4}}>💡 Hướng dẫn sửa</div>
                          <div style={{fontSize:12,color:C.dark,lineHeight:1.55}}>{selErr.huong_sua}</div>
                        </div>
                        <div style={{background:C.blueBg,borderRadius:8,padding:"9px 11px",border:`1px solid ${C.blue}25`}}>
                          <div style={{fontSize:9.5,fontWeight:700,color:C.blue,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:5}}>📋 Chế độ áp dụng</div>
                          <div style={{fontSize:11.5,color:C.muted}}>Rule #{selErr.rule_stt}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Danh sách rule ── */}
              {ktTab==="rules"&&(
                <div>
                  <div style={{background:C.card,borderRadius:12,padding:"11px 14px",border:`1px solid ${C.border}`,marginBottom:11}}>
                    <div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"flex-end"}}>
                      <div style={{flex:"2 1 200px"}}><label style={Lbl}>Tìm rule</label><input value={rSearch} onChange={e=>{setRSearch(e.target.value);setRPage(1);}} placeholder="Tên trường, mô tả..." style={{...Inp,width:"100%"}}/></div>
                      <div style={{flex:"0 1 110px"}}><label style={Lbl}>Loại XML</label>
                        <select value={rXML} onChange={e=>{setRXML(e.target.value);setRPage(1);}} style={{...Inp,width:"100%"}}>
                          <option>Tất cả</option>{Object.keys(XML_META).map(x=><option key={x}>{x}</option>)}<option>Tiền giường</option>
                        </select>
                      </div>
                      <div style={{flex:"0 1 165px"}}><label style={Lbl}>Loại kiểm tra</label>
                        <select value={rCat} onChange={e=>{setRCat(e.target.value);setRPage(1);}} style={{...Inp,width:"100%"}}>
                          <option>Tất cả</option>{Object.entries(CAT_CFG).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
                        </select>
                      </div>
                      <button onClick={()=>{setRSearch("");setRXML("Tất cả");setRCat("Tất cả");setRPage(1);}} style={{height:34,padding:"0 11px",borderRadius:8,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>↺</button>
                      <div style={{fontSize:12,color:C.faint,paddingBottom:2}}><b style={{color:C.terra}}>{rulesData.total}</b> / {ruleStats.total} rules</div>
                      <div style={{display:"flex",gap:6,marginLeft:"auto",paddingBottom:1}}>
                        <input type="file" accept=".xlsx,.xls,.csv" ref={ruleFileRef} style={{display:"none"}} onChange={async e=>{
                          const file=e.target.files?.[0];if(!file)return;
                          const fd=new FormData();fd.append("file",file);
                          try{const res=await apiFetch("/api/check-rules/import",{method:"POST",body:fd});const d=await res.json();
                            alert(`Import: ${d.inserted} thêm, ${d.updated} cập nhật${d.errors?.length?`, ${d.errors.length} lỗi`:""}`);
                            fetchRules();fetchRuleStats();fetchModeCounts();
                          }catch(er){alert("Import lỗi: "+er.message);}
                          e.target.value="";
                        }}/>
                        <button onClick={()=>ruleFileRef.current?.click()} style={{height:34,padding:"0 12px",borderRadius:8,border:`1.5px solid ${C.border}`,background:C.card,color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer"}}>📥 Import Excel</button>
                        <button onClick={()=>setRuleModal({stt:"",xml_type:"XML1",ten_truong:"",mo_ta:"",loai_kiem_tra:"blank",ap_dung_his:true,ap_dung_nhap:true,ap_dung_sau:false})} style={{height:34,padding:"0 12px",borderRadius:8,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer",boxShadow:`0 3px 10px ${C.orange}44`}}>+ Thêm rule</button>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:5,marginTop:9,flexWrap:"wrap"}}>
                      {Object.entries(CAT_CFG).map(([key,cfg])=>(
                        <button key={key} onClick={()=>{setRCat(rCat===key?"Tất cả":key);setRPage(1);}} style={{padding:"3px 9px",borderRadius:10,border:`1.5px solid ${rCat===key?cfg.color:C.border}`,background:rCat===key?cfg.bg:"transparent",color:rCat===key?cfg.color:C.muted,fontSize:10.5,fontWeight:rCat===key?700:500,cursor:"pointer"}}>
                          {cfg.icon} {cfg.label} <span style={{opacity:.65}}>({ruleStats.by_category?.[key]||0})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,overflow:"hidden",position:"relative"}}>
                    {rulesLoading&&<div style={{position:"absolute",inset:0,background:"rgba(255,255,255,.7)",zIndex:5,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:C.orange,fontWeight:700}}>Đang tải...</div>}
                    <div style={{overflowX:"auto"}}>
                      <table style={{width:"100%",borderCollapse:"collapse",fontSize:12.5}}>
                        <thead><tr style={{background:"#FDF3EC"}}>
                          {["STT","XML","Tên trường","Mô tả rule","Loại","HIS","Nhập/Duyệt","Sau XML",""].map(h=>(
                            <th key={h} style={{padding:"8px 10px",textAlign:"left",color:"#7C3413",fontWeight:700,fontSize:10,letterSpacing:"0.04em",textTransform:"uppercase",borderBottom:`2px solid #EDD9C8`,whiteSpace:"nowrap"}}>{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {pagedRules.map((r,i)=>{
                            const cfg=CAT_CFG[r.loai_kiem_tra]||CAT_CFG.other;
                            const xmlC=XML_META[r.xml_type]?.color||C.muted;
                            return(
                              <tr key={r.stt} style={{background:i%2===0?C.card:"#FBF7F2"}}>
                                <td style={{...TdS,fontWeight:700,color:C.faint,fontSize:11}}>{r.stt}</td>
                                <td style={TdS}><span style={{background:xmlC+"18",color:xmlC,padding:"2px 7px",borderRadius:6,fontSize:10.5,fontWeight:700,whiteSpace:"nowrap"}}>{XML_META[r.xml_type]?.icon} {r.xml_type}</span></td>
                                <td style={{...TdS,fontFamily:"monospace",fontSize:11,color:C.blue,whiteSpace:"nowrap"}}>{r.ten_truong}</td>
                                <td style={{...TdS,maxWidth:360,whiteSpace:"normal",lineHeight:1.45,fontSize:12}}>{r.mo_ta}</td>
                                <td style={TdS}><span style={{display:"inline-flex",alignItems:"center",gap:3,background:cfg.bg,color:cfg.color,padding:"2px 7px",borderRadius:9,fontSize:10,fontWeight:700,whiteSpace:"nowrap"}}>{cfg.icon} {cfg.label}</span></td>
                                <td style={{...TdS,textAlign:"center"}}>{r.ap_dung_his?<span style={{color:C.green,fontWeight:800,fontSize:13}}>✓</span>:<span style={{color:"#E5D5C5"}}>—</span>}</td>
                                <td style={{...TdS,textAlign:"center"}}>{r.ap_dung_nhap?<span style={{color:C.green,fontWeight:800,fontSize:13}}>✓</span>:<span style={{color:"#E5D5C5"}}>—</span>}</td>
                                <td style={{...TdS,textAlign:"center"}}>{r.ap_dung_sau?<span style={{color:C.orange,fontWeight:800,fontSize:13}}>✓</span>:<span style={{color:"#E5D5C5"}}>—</span>}</td>
                                <td style={{...TdS,textAlign:"center"}}>
                                  <button onClick={()=>setRuleModal({...r,_edit:true})} style={{background:"none",border:"none",cursor:"pointer",fontSize:13,padding:"2px 4px"}} title="Sửa">✏️</button>
                                  <button onClick={async()=>{if(!confirm("Xoá rule #"+r.stt+"?"))return;await apiFetch(`/api/check-rules/${r.stt}`,{method:"DELETE"});fetchRules();fetchRuleStats();fetchModeCounts();}} style={{background:"none",border:"none",cursor:"pointer",fontSize:13,padding:"2px 4px"}} title="Xoá">🗑</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {/* Pagination */}
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 13px",borderTop:`1px solid ${C.border}`,background:"#FDF8F4"}}>
                      <span style={{fontSize:11.5,color:C.muted}}>Trang <b style={{color:C.terra}}>{rPage}</b> / {totalPages} · {pagedRules.length}/{rulesData.total}</span>
                      <div style={{display:"flex",gap:4}}>
                        <button onClick={()=>setRPage(p=>Math.max(1,p-1))} disabled={rPage===1} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:rPage===1?C.border:C.muted,fontWeight:600,fontSize:12,cursor:rPage===1?"default":"pointer"}}>←</button>
                        {Array.from({length:Math.min(5,totalPages)},(_,i)=>{
                          const pg=rPage<=3?i+1:rPage>=totalPages-2?totalPages-4+i:rPage-2+i;
                          if(pg<1||pg>totalPages)return null;
                          return(<button key={pg} onClick={()=>setRPage(pg)} style={{width:28,height:28,borderRadius:7,border:pg===rPage?"none":`1.5px solid ${C.border}`,background:pg===rPage?`linear-gradient(135deg,${C.orange},${C.terra})`:C.card,color:pg===rPage?"#fff":C.muted,fontWeight:pg===rPage?800:500,fontSize:12,cursor:"pointer"}}>{pg}</button>);
                        })}
                        <button onClick={()=>setRPage(p=>Math.min(totalPages,p+1))} disabled={rPage===totalPages} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:rPage===totalPages?C.border:C.muted,fontWeight:600,fontSize:12,cursor:rPage===totalPages?"default":"pointer"}}>→</button>
                      </div>
                      <span style={{fontSize:10.5,color:C.faint}}>check_rules DB</span>
                    </div>
                  </div>
                </div>
              )}

              </div>
            </div>
          )}

          {/* ══════════════════ DANH MỤC ══════════════════ */}
          {page==="danhmuc"&&(
            <div style={{padding:"16px 22px"}}>
              {/* Sub-tab bar */}
              <div style={{display:"flex",gap:6,marginBottom:16,borderBottom:`1px solid ${C.border}`,paddingBottom:8}}>
                {[{id:"khoa",label:"Khoa KCB"},{id:"dvkt",label:"Giường/TT/PT"},{id:"nv_yte",label:"Nhân viên y tế"},{id:"benh_icd",label:"Bệnh ICD"},{id:"thiet_bi",label:"Thiết bị"},{id:"don_vi",label:"Đơn vị"},{id:"users",label:"Người dùng"}].map(t=>(
                  <button key={t.id} onClick={()=>{setDmTab(t.id);setDmPage(1);setDmSearch("");setDmCskcbFilter("");setDmHieuluc("");}} style={{padding:"8px 14px",borderRadius:8,border:"none",background:dmTab===t.id?`${C.orange}18`:"transparent",color:dmTab===t.id?C.terra:C.muted,fontWeight:dmTab===t.id?700:500,fontSize:13,cursor:"pointer"}}>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Header actions */}
              {dmTab!=="users"&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,gap:8,flexWrap:"wrap"}}>
                <div style={{display:"flex",gap:8,alignItems:"center",flex:1}}>
                  <input style={{...Inp,width:200}} placeholder="Tìm kiếm..." value={dmSearch} onChange={e=>{setDmSearch(e.target.value);setDmPage(1);}} />
                  {dmTab==="dvkt" && (
                    <select value={dvktLoai} onChange={e=>{setDvktLoai(e.target.value);setDmPage(1);}} style={{...Inp,width:160}}>
                      <option value="">Tất cả loại</option>
                      <option value="giuong">Giường</option>
                      <option value="ttpt">TT/PT</option>
                    </select>
                  )}
                  {isAdmin && (dmTab==="dvkt"||dmTab==="nv_yte") && (
                    <select value={dmCskcbFilter} onChange={e=>{setDmCskcbFilter(e.target.value);setDmPage(1);}} style={{...Inp,width:220}}>
                      <option value="">-- Tất cả đơn vị --</option>
                      {dmOrgs.map(o=><option key={o.id} value={o.ma}>{o.ma} — {o.ten}</option>)}
                    </select>
                  )}
                  {(dmTab==="benh_icd"||dmTab==="don_vi") && (
                    <select value={dmHieuluc} onChange={e=>{setDmHieuluc(e.target.value);setDmPage(1);}} style={{...Inp,width:140}}>
                      <option value="">Tất cả</option>
                      <option value="1">Hoạt động</option>
                      <option value="0">Không HĐ</option>
                    </select>
                  )}
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={handleDmExport} style={{height:36,padding:"0 14px",borderRadius:9,border:`1.5px solid ${C.border}`,background:C.card,color:C.muted,fontWeight:600,fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:5}}>📊 Xuất báo cáo</button>
                  <div style={{position:"relative"}} data-dm-drop>
                    <button onClick={()=>setDmDropOpen(!dmDropOpen)} disabled={dmImporting} style={{height:36,padding:"0 14px",borderRadius:9,border:`1.5px solid ${C.terra}`,background:"transparent",color:C.terra,fontWeight:600,fontSize:12,cursor:dmImporting?"default":"pointer",opacity:dmImporting?0.5:1,display:"flex",alignItems:"center",gap:5}}>{dmImporting?"⏳ Đang import...":"📥 Import ▾"}</button>
                    {dmDropOpen&&!dmImporting&&<div style={{position:"absolute",top:"100%",right:0,marginTop:4,background:C.card,border:`1px solid ${C.border}`,borderRadius:9,boxShadow:"0 4px 16px rgba(0,0,0,0.12)",zIndex:50,minWidth:180,overflow:"hidden"}}>
                      <button onClick={()=>{setDmDropOpen(false);dmFileRef.current?.click();}} style={{width:"100%",padding:"10px 14px",border:"none",background:"transparent",color:C.dark,fontSize:12,fontWeight:500,cursor:"pointer",textAlign:"left",display:"flex",alignItems:"center",gap:8,borderBottom:`1px solid ${C.border}`}} onMouseEnter={e=>e.currentTarget.style.background=`${C.orange}10`} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>📄 Import file Excel</button>
                      <button onClick={handleDmTemplate} style={{width:"100%",padding:"10px 14px",border:"none",background:"transparent",color:C.dark,fontSize:12,fontWeight:500,cursor:"pointer",textAlign:"left",display:"flex",alignItems:"center",gap:8}} onMouseEnter={e=>e.currentTarget.style.background=`${C.orange}10`} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>📋 Tải file mẫu</button>
                    </div>}
                  </div>
                  <button onClick={()=>setDmModal({type:"ADD",entity:dmTab,item:{}})} style={{height:36,padding:"0 14px",borderRadius:9,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer"}}>+ Thêm mới</button>
                </div>
              </div>}
              {dmTab!=="users"&&<input ref={dmFileRef} type="file" accept=".xls,.xlsx" style={{display:"none"}} onChange={handleDmFileChange}/>}

              {/* Table — existing danh muc entities */}
              {dmTab!=="users"&&<div style={{background:C.card,borderRadius:10,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                <table style={{width:"100%",borderCollapse:"collapse"}}>
                  <thead style={{background:"#FBF7F2",borderBottom:`1px solid ${C.border}`}}>
                    <tr>
                      {dmTab==="khoa"&&(<><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã khoa</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên khoa</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã CSKCB</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Loại KCB</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Bàn khám</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Giường PĐ</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Giường TK</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>HSCC</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hiệu lực</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                      {dmTab==="dvkt"&&(<><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Loại</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã tương đương</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên DVKT</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>P.loại</th><th style={{...TdS,fontWeight:700,textAlign:"right",paddingRight:18}}>Đơn giá</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Quyết định</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Từ ngày</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Đến ngày</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hiệu lực</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                      {dmTab==="nv_yte"&&(<><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã khoa</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Họ tên</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã BHXH</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Chức danh</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>CCHN</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>CSKCB</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hiệu lực</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                      {dmTab==="benh_icd"&&(<><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã ICD</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên bệnh</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hiệu lực</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                      {dmTab==="don_vi"&&(<><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên đơn vị</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã tuyến</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Tuyến BV</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>PK ĐKKV</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Cấp CM</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Check XML</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hoạt động</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                      {dmTab==="thiet_bi"&&(<><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên TB</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Ký hiệu</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Công ty SX</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Nước SX</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Năm SX</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Năm SD</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Mã máy</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>Số LH</th><th style={{...TdS,fontWeight:700,textAlign:"left"}}>CSKCB</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hiệu lực</th><th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th></>)}
                    </tr>
                  </thead>
                  <tbody>
                    {dmLoading?<tr><td colSpan={10} style={{...TdS,textAlign:"center",color:C.faint}}>Đang tải...</td></tr>
                    :(()=>{const rows=dmData.data.filter(row=>{
                      if(dmTab==="dvkt") return row.ma_tuong_duong||row.ten_dvkt_pheduyet;
                      if(dmTab==="nv_yte") return row.ho_ten||row.ma_bhxh;
                      if(dmTab==="don_vi") return row.ma||row.ten;
                      if(dmTab==="thiet_bi") return row.ten_tb||row.ma_may;
                      return true;
                    });return rows.length===0?<tr><td colSpan={10} style={{...TdS,textAlign:"center",color:C.faint}}>Không có dữ liệu</td></tr>
                    :rows.map((row,i)=>(
                        <tr key={row.ma||row.id||i} style={{background:i%2===0?C.card:"#FBF7F2",borderBottom:`1px solid ${C.border}`}}>
                          {dmTab==="khoa"&&(
                            <>
                              <td style={TdS}>{row.ma}</td>
                              <td style={TdS}>{row.ten}</td>
                              <td style={TdS}>{row.ma_cskcb}</td>
                              <td style={TdS}>{row.ma_loai_kcb}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.ban_kham}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.giuong_pd}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.giuong_tk}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.giuong_hscc}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hieuluc?C.greenBg:C.redBg,color:row.hieuluc?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hieuluc?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"khoa",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("khoa","id",row.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                          {dmTab==="dvkt"&&(
                            <>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:600,background:row.loai==="giuong"?"#E0F2FE":"#FEF3C7",color:row.loai==="giuong"?"#0369A1":"#92400E",padding:"2px 8px",borderRadius:10}}>{row.loai==="giuong"?"Giường":"TT/PT"}</span></td>
                              <td style={TdS}>{row.ma_tuong_duong}</td>
                              <td style={TdS}>{row.ten_dvkt_pheduyet||""}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.phan_loai_pttt??""}</td>
                              <td style={{...TdS,textAlign:"right",paddingRight:18}}>{fmtGia(row.don_gia)}</td>
                              <td style={TdS}>{(row.quyet_dinh||"").slice(0,20)}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.tungay||""}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.denngay||""}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hieuluc?C.greenBg:C.redBg,color:row.hieuluc?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hieuluc?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"dvkt",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("dvkt","id",row.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                          {dmTab==="nv_yte"&&(
                            <>
                              <td style={TdS}>{(row.ma_khoa||"").split(";")[0]}</td>
                              <td style={TdS}>{(row.ho_ten||"").slice(0,18)}</td>
                              <td style={TdS}>{row.ma_bhxh}</td>
                              <td style={TdS}>{row.chucdanh_nn||"-"}</td>
                              <td style={TdS}>{row.macchn?.slice(0,15)||"-"}</td>
                              <td style={TdS}><div>{row.cskcb}</div>{dmOrgs.find(o=>o.ma===row.cskcb)?.ten && <div style={{color:C.muted,fontSize:11}}>{dmOrgs.find(o=>o.ma===row.cskcb).ten}</div>}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hieuluc?C.greenBg:C.redBg,color:row.hieuluc?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hieuluc?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"nv_yte",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("nv_yte","id",row.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                          {dmTab==="benh_icd"&&(
                            <>
                              <td style={TdS}>{row.icd}</td>
                              <td style={TdS}>{row.ten}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hieuluc?C.greenBg:C.redBg,color:row.hieuluc?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hieuluc?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"benh_icd",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("benh_icd","ma",row.ma)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                          {dmTab==="don_vi"&&(
                            <>
                              <td style={TdS}>{row.ma}</td>
                              <td style={TdS}>{(row.ten||"").slice(0,40)}</td>
                              <td style={TdS}>{row.ma_tuyen_ten}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.tuyen_bv}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.phongkham_dkkv?"Có":"Không"}</td>
                              <td style={TdS}>{row.cap_chuyen_mon}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.checkml!=null?(row.checkml?"Có":"Không"):"-"}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hoatdong?C.greenBg:C.redBg,color:row.hoatdong?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hoatdong?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"don_vi",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("don_vi","id",row.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                          {dmTab==="thiet_bi"&&(
                            <>
                              <td style={TdS}>{(row.ten_tb||"").slice(0,40)}</td>
                              <td style={TdS}>{row.ky_hieu}</td>
                              <td style={TdS}>{row.congty_sx}</td>
                              <td style={TdS}>{row.nuoc_sx}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.nam_sx}</td>
                              <td style={{...TdS,textAlign:"center"}}>{row.nam_sd}</td>
                              <td style={TdS}>{row.ma_may}</td>
                              <td style={TdS}>{row.so_luu_hanh}</td>
                              <td style={TdS}>{row.cskcb}</td>
                              <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:row.hieuluc?C.greenBg:C.redBg,color:row.hieuluc?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{row.hieuluc?"Hoạt động":"Không HĐ"}</span></td>
                              <td style={{...TdS,textAlign:"center",display:"flex",gap:4,justifyContent:"center"}}><button onClick={()=>setDmModal({type:"EDIT",entity:"thiet_bi",item:row})} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleDmDelete("thiet_bi","id",row.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></td>
                            </>
                          )}
                        </tr>
                    ))})()}
                  </tbody>
                </table>
              </div>}

              {dmTab!=="users"&&(<>
              {/* Pagination */}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 13px",marginTop:12,fontSize:12,color:C.muted}}>
                <div>Trang <b style={{color:C.terra}}>{dmPage}</b> / {dmData.last_page} · {dmData.total} item</div>
                <div style={{display:"flex",gap:4}}>
                  <button onClick={()=>setDmPage(p=>Math.max(1,p-1))} disabled={dmPage===1} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:dmPage===1?C.border:C.muted,fontWeight:600,fontSize:12,cursor:dmPage===1?"default":"pointer"}}>←</button>
                  {Array.from({length:Math.min(dmData.last_page,5)},(_,i)=>i+1).map(p=>(
                    <button key={p} onClick={()=>setDmPage(p)} style={{width:28,height:28,borderRadius:7,border:dmPage===p?"none":`1.5px solid ${C.border}`,background:dmPage===p?`linear-gradient(135deg,${C.orange},${C.terra})`:C.card,color:dmPage===p?"#fff":C.muted,fontWeight:dmPage===p?800:500,fontSize:12,cursor:"pointer"}}>{p}</button>
                  ))}
                  <button onClick={()=>setDmPage(p=>Math.min(dmData.last_page,p+1))} disabled={dmPage>=dmData.last_page} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:dmPage>=dmData.last_page?C.border:C.muted,fontWeight:600,fontSize:12,cursor:dmPage>=dmData.last_page?"default":"pointer"}}>→</button>
                </div>
              </div>

              {/* Modal */}
              <DmModalComp modal={dmModal} onClose={()=>setDmModal(null)} onSave={handleDmSave} />

              {/* Import Preview Modal */}
              {dmImportPreview&&(
                <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
                  <div style={{background:C.card,borderRadius:14,width:"92vw",maxWidth:960,maxHeight:"88vh",display:"flex",flexDirection:"column",border:`1px solid ${C.border}`,boxShadow:"0 20px 60px rgba(0,0,0,0.25)"}}>
                    {/* Header */}
                    <div style={{padding:"18px 24px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div>
                        <h3 style={{margin:0,fontSize:16,fontWeight:800,color:C.terra}}>Xem trước dữ liệu import</h3>
                        <div style={{fontSize:12,color:C.muted,marginTop:4}}>
                          Tổng: <b>{dmImportPreview.rows.length}</b> dòng
                          {dmImportPreview.errors.length>0&&<span style={{color:C.red,marginLeft:8}}>| Lỗi: <b>{new Set(dmImportPreview.errors.map(e=>e.row)).size}</b> dòng</span>}
                          {dmImportPreview.errors.length===0&&<span style={{color:C.green,marginLeft:8}}>| Tất cả hợp lệ</span>}
                        </div>
                      </div>
                      <button onClick={()=>setDmImportPreview(null)} style={{background:"none",border:"none",fontSize:18,cursor:"pointer",color:C.muted,padding:4}}>✕</button>
                    </div>

                    {/* Error banner */}
                    {dmImportPreview.errors.length>0&&(
                      <div style={{padding:"10px 24px",background:C.redBg,borderBottom:`1px solid ${C.red}22`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontSize:12,color:C.red,fontWeight:600}}>⚠ Có {new Set(dmImportPreview.errors.map(e=>e.row)).size} dòng lỗi (highlight đỏ). Các dòng này sẽ bị bỏ qua khi import.</span>
                        <button onClick={handleExportErrors} style={{height:30,padding:"0 12px",borderRadius:7,border:`1px solid ${C.red}44`,background:"transparent",color:C.red,fontWeight:600,fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>📥 Tải file lỗi</button>
                      </div>
                    )}

                    {/* Table */}
                    <div style={{flex:1,overflow:"auto",padding:"0 4px"}} onScroll={e=>{const el=e.currentTarget;if(el.scrollTop+el.clientHeight>=el.scrollHeight-40&&previewLimit<dmImportPreview.rows.length)setPreviewLimit(v=>Math.min(v+100,dmImportPreview.rows.length));}}>
                      <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                        <thead style={{position:"sticky",top:0,background:"#FBF7F2",zIndex:2}}>
                          <tr>
                            <th style={{...TdS,fontWeight:700,textAlign:"center",width:40}}>#</th>
                            {dmImportPreview.headers.map((h,ci)=><th key={ci} style={{...TdS,fontWeight:700,textAlign:"left"}}>{h}</th>)}
                            <th style={{...TdS,fontWeight:700,textAlign:"center",width:100}}>Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dmImportPreview.rows.slice(0,previewLimit).map((row,i)=>{
                            const rowErrs=dmImportPreview.errors.filter(e=>e.row===i);
                            const hasErr=rowErrs.length>0;
                            return(
                              <tr key={i} style={{background:hasErr?"#FEF2F2":i%2===0?C.card:"#FBF7F2",borderBottom:`1px solid ${C.border}`}}>
                                <td style={{...TdS,textAlign:"center",color:C.faint,fontSize:11}}>{i+2}</td>
                                {dmImportPreview.headers.map((_,ci)=><td key={ci} style={{...TdS,maxWidth:180,overflow:"hidden",textOverflow:"ellipsis"}}>{row[ci]!=null?String(row[ci]):""}</td>)}
                                <td style={{...TdS,textAlign:"center"}}>{hasErr
                                  ?<span title={rowErrs.map(e=>e.msg).join("\n")} style={{fontSize:10,fontWeight:700,color:C.red,background:C.redBg,padding:"2px 8px",borderRadius:10,cursor:"help"}}>Lỗi</span>
                                  :<span style={{fontSize:10,fontWeight:700,color:C.green,background:C.greenBg,padding:"2px 8px",borderRadius:10}}>OK</span>
                                }</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {previewLimit<dmImportPreview.rows.length&&<div style={{padding:"12px 20px",fontSize:12,color:C.muted,textAlign:"center"}}>Đang hiển thị {previewLimit}/{dmImportPreview.rows.length} dòng — cuộn xuống để xem thêm</div>}
                    </div>

                    {/* Footer */}
                    <div style={{padding:"14px 24px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"flex-end",gap:10}}>
                      <button onClick={()=>setDmImportPreview(null)} style={{height:36,padding:"0 18px",borderRadius:9,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:13,cursor:"pointer"}}>Huỷ</button>
                      <button onClick={handleConfirmImport} disabled={dmImporting} style={{height:36,padding:"0 18px",borderRadius:9,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:13,cursor:dmImporting?"default":"pointer",opacity:dmImporting?0.6:1}}>
                        {dmImporting?"⏳ Đang import...":`Xác nhận Import (${dmImportPreview.rows.length-new Set(dmImportPreview.errors.map(e=>e.row)).size} dòng)`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              </>)}

              {/* ══════════ USERS TAB ══════════ */}
              {dmTab==="users"&&(
                <>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                    <div style={{fontSize:13,color:C.muted}}>Quản lý tài khoản người dùng</div>
                    <button onClick={()=>{setDmUserModal({type:"ADD",item:{}});setDmUserForm({role_id:dmRoles[0]?.id||"",dm_cskcb_id:authUser?.organization?.id||"",subscription_start:new Date().toISOString().slice(0,10),subscription_months:3});}} style={{height:36,padding:"0 14px",borderRadius:9,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer"}}>+ Thêm người dùng</button>
                  </div>
                  <div style={{background:C.card,borderRadius:10,border:`1px solid ${C.border}`,overflow:"hidden"}}>
                    <table style={{width:"100%",borderCollapse:"collapse"}}>
                      <thead style={{background:"#FBF7F2",borderBottom:`1px solid ${C.border}`}}>
                        <tr>
                          <th style={{...TdS,fontWeight:700,textAlign:"left"}}>Tên</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"left"}}>Email</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"left"}}>Đơn vị</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"left"}}>Vai trò</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hết hạn</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"center"}}>Trạng thái</th>
                          <th style={{...TdS,fontWeight:700,textAlign:"center"}}>Hành động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dmUsersLoading?<tr><td colSpan={7} style={{...TdS,textAlign:"center",color:C.muted}}>Đang tải...</td></tr>:
                        (dmUsers.data||[]).map((u,i)=>{
                          const expDate=u.subscription_expires_at?new Date(u.subscription_expires_at):null;
                          const isExpired=expDate&&expDate<new Date();
                          return(
                          <tr key={u.id} style={{background:i%2===0?C.card:"#FBF7F2",borderBottom:`1px solid ${C.border}`}}>
                            <td style={TdS}><div style={{fontWeight:600}}>{u.name}</div>{u.ho_ten&&u.ho_ten!==u.name&&<div style={{fontSize:10,color:C.muted}}>{u.ho_ten}</div>}</td>
                            <td style={TdS}>{u.email}</td>
                            <td style={{...TdS,fontSize:11}}>{u.organization?.ten||"—"}<div style={{fontSize:9,color:C.muted}}>{u.organization?.ma||""}</div></td>
                            <td style={TdS}><span style={{fontSize:10,fontWeight:700,background:`${C.purple}12`,color:C.purple,padding:"2px 8px",borderRadius:10}}>{u.role?.display_name||u.role?.name||"—"}</span></td>
                            <td style={{...TdS,textAlign:"center",fontSize:11}}>{expDate?<span style={{fontSize:10,fontWeight:700,background:isExpired?C.redBg:C.greenBg,color:isExpired?C.red:C.green,padding:"2px 8px",borderRadius:10}}>{expDate.toLocaleDateString("vi-VN")}</span>:"—"}</td>
                            <td style={{...TdS,textAlign:"center"}}><span style={{fontSize:10,fontWeight:700,background:u.is_active?C.greenBg:C.redBg,color:u.is_active?C.green:C.red,padding:"2px 8px",borderRadius:10}}>{u.is_active?"Hoạt động":"Khoá"}</span></td>
                            <td style={{...TdS,textAlign:"center"}}>{u.id!==authUser?.id&&<><button onClick={()=>{setDmUserModal({type:"EDIT",item:u});setDmUserForm({name:u.name,ho_ten:u.ho_ten||"",email:u.email,dien_thoai:u.dien_thoai||"",role_id:u.role_id,is_active:u.is_active?1:0,dm_cskcb_id:u.dm_cskcb_id,subscription_start:u.subscription_start?.slice(0,10)||"",subscription_months:u.subscription_months||""});}} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>✏</button><button onClick={()=>handleUserDelete(u.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>🗑</button></>}</td>
                          </tr>
                          );})}
                      </tbody>
                    </table>
                  </div>
                  {/* Users pagination */}
                  {dmUsers.last_page>1&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,fontSize:12,color:C.muted}}>
                    <div>Trang <b style={{color:C.terra}}>{dmUsersPage}</b> / {dmUsers.last_page} · {dmUsers.total} người dùng</div>
                    <div style={{display:"flex",gap:4}}>
                      <button onClick={()=>setDmUsersPage(p=>Math.max(1,p-1))} disabled={dmUsersPage===1} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:dmUsersPage===1?C.border:C.muted,fontWeight:600,fontSize:12,cursor:dmUsersPage===1?"default":"pointer"}}>←</button>
                      <button onClick={()=>setDmUsersPage(p=>Math.min(dmUsers.last_page,p+1))} disabled={dmUsersPage===dmUsers.last_page} style={{height:28,padding:"0 10px",borderRadius:7,border:`1.5px solid ${C.border}`,background:C.card,color:dmUsersPage===dmUsers.last_page?C.border:C.muted,fontWeight:600,fontSize:12,cursor:dmUsersPage===dmUsers.last_page?"default":"pointer"}}>→</button>
                    </div>
                  </div>}

                  {/* User Modal */}
                  {dmUserModal&&(
                    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}} onClick={()=>setDmUserModal(null)}>
                      <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:14,padding:"22px 26px",width:520,maxHeight:"80vh",overflow:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
                        <div style={{fontSize:16,fontWeight:700,color:C.dark,marginBottom:16}}>{dmUserModal.type==="ADD"?"Thêm người dùng":"Sửa thông tin"}</div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                          <div style={{gridColumn:"1/-1"}}><label style={Lbl}>Đơn vị *</label><select style={{...Inp,width:"100%"}} value={dmUserForm.dm_cskcb_id||""} onChange={e=>setDmUserForm({...dmUserForm,dm_cskcb_id:parseInt(e.target.value)})}><option value="">-- Chọn đơn vị --</option>{dmOrgs.map(o=><option key={o.id} value={o.id}>{o.ma} — {o.ten}</option>)}</select></div>
                          <div><label style={Lbl}>Tên hiển thị *</label><input style={{...Inp,width:"100%"}} value={dmUserForm.name||""} onChange={e=>setDmUserForm({...dmUserForm,name:e.target.value})}/></div>
                          <div><label style={Lbl}>Họ tên đầy đủ</label><input style={{...Inp,width:"100%"}} value={dmUserForm.ho_ten||""} onChange={e=>setDmUserForm({...dmUserForm,ho_ten:e.target.value})}/></div>
                          <div><label style={Lbl}>Email *</label><input type="email" style={{...Inp,width:"100%"}} value={dmUserForm.email||""} onChange={e=>setDmUserForm({...dmUserForm,email:e.target.value})}/></div>
                          <div><label style={Lbl}>{dmUserModal.type==="ADD"?"Mật khẩu *":"Mật khẩu (để trống = giữ)"}</label><input type="password" style={{...Inp,width:"100%"}} value={dmUserForm.password||""} onChange={e=>setDmUserForm({...dmUserForm,password:e.target.value})}/></div>
                          <div><label style={Lbl}>Điện thoại</label><input style={{...Inp,width:"100%"}} value={dmUserForm.dien_thoai||""} onChange={e=>setDmUserForm({...dmUserForm,dien_thoai:e.target.value})}/></div>
                          <div><label style={Lbl}>Vai trò *</label><select style={{...Inp,width:"100%"}} value={dmUserForm.role_id||""} onChange={e=>setDmUserForm({...dmUserForm,role_id:parseInt(e.target.value)})}><option value="">-- Chọn --</option>{dmRoles.map(r=><option key={r.id} value={r.id}>{r.display_name||r.name}</option>)}</select></div>
                          {dmUserModal.type==="EDIT"&&<div><label style={Lbl}>Trạng thái</label><select style={{...Inp,width:"100%"}} value={dmUserForm.is_active??1} onChange={e=>setDmUserForm({...dmUserForm,is_active:parseInt(e.target.value)})}><option value={1}>Hoạt động</option><option value={0}>Khoá</option></select></div>}
                        </div>
                        <div style={{borderTop:`1px solid ${C.border}`,marginTop:14,paddingTop:14}}>
                          <div style={{fontSize:13,fontWeight:700,color:C.dark,marginBottom:10}}>Thời hạn sử dụng</div>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                            <div><label style={Lbl}>Ngày khởi tạo</label><input type="date" style={{...Inp,width:"100%"}} value={dmUserForm.subscription_start||""} onChange={e=>setDmUserForm({...dmUserForm,subscription_start:e.target.value})}/></div>
                            <div><label style={Lbl}>Thời hạn (tháng)</label><select style={{...Inp,width:"100%"}} value={dmUserForm.subscription_months||""} onChange={e=>setDmUserForm({...dmUserForm,subscription_months:parseInt(e.target.value)||""})}><option value="">-- Chọn --</option><option value={3}>3 tháng</option><option value={6}>6 tháng</option><option value={9}>9 tháng</option><option value={12}>12 tháng</option></select></div>
                            <div><label style={Lbl}>Ngày hết hạn</label><div style={{...Inp,width:"100%",display:"flex",alignItems:"center",background:"#f5f3f0",color:C.dark,fontWeight:600}}>{(()=>{const s=dmUserForm.subscription_start;const m=dmUserForm.subscription_months;if(!s||!m)return"—";const d=new Date(s);d.setMonth(d.getMonth()+m);return d.toLocaleDateString("vi-VN");})()}</div></div>
                          </div>
                        </div>
                        <div style={{display:"flex",gap:9,justifyContent:"flex-end",marginTop:16}}>
                          <button onClick={()=>setDmUserModal(null)} style={{height:36,padding:"0 18px",borderRadius:9,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,fontWeight:600,fontSize:13,cursor:"pointer"}}>Huỷ</button>
                          <button onClick={handleUserSave} disabled={dmUserSaving||!dmUserForm.name||!dmUserForm.email||!dmUserForm.role_id||!dmUserForm.dm_cskcb_id||(dmUserModal.type==="ADD"&&!dmUserForm.password)} style={{height:36,padding:"0 18px",borderRadius:9,border:"none",background:(dmUserForm.name&&dmUserForm.email&&dmUserForm.role_id&&dmUserForm.dm_cskcb_id&&(dmUserModal.type!=="ADD"||dmUserForm.password))?`linear-gradient(135deg,${C.orange},${C.terra})`:"#ccc",color:"#fff",fontWeight:700,fontSize:13,cursor:(dmUserForm.name&&dmUserForm.email&&dmUserForm.dm_cskcb_id)?"pointer":"default"}}>{dmUserSaving?"Đang lưu...":(dmUserModal.type==="ADD"?"Thêm":"Cập nhật")}</button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ══════════════════ OTHER PAGES ══════════════════ */}
          {!["dashboard","import","danhsach","kiemtra","danhmuc"].includes(page)&&(
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",flexDirection:"column",gap:12,color:C.muted}}>
              <div style={{fontSize:50}}>{NAV.flatMap(g=>g.items).find(i=>i.id===page)?.icon||"📂"}</div>
              <div style={{fontSize:18,fontWeight:700,color:C.dark}}>{NAV.flatMap(g=>g.items).find(i=>i.id===page)?.label}</div>
              <div style={{fontSize:13}}>Tính năng đang phát triển · Cần import file XML tương ứng</div>
              <div style={{display:"flex",gap:9,marginTop:6}}>
                <button onClick={()=>setPage("import")} style={{height:36,padding:"0 18px",borderRadius:9,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer"}}>⬆ Import XML</button>
                <button onClick={()=>setPage("kiemtra")} style={{height:36,padding:"0 18px",borderRadius:9,border:`1.5px solid ${C.orange}`,background:"transparent",color:C.terra,fontWeight:700,fontSize:13,cursor:"pointer"}}>✅ Kiểm tra hồ sơ</button>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ── Rule Add/Edit Modal ── */}
      {ruleModal&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.35)",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setRuleModal(null)}>
          <div style={{background:C.card,borderRadius:16,padding:"22px 26px",width:520,maxHeight:"85vh",overflow:"auto",boxShadow:"0 20px 60px rgba(0,0,0,.2)"}} onClick={e=>e.stopPropagation()}>
            <div style={{fontSize:16,fontWeight:700,color:C.dark,marginBottom:16}}>{ruleModal._edit?"Sửa rule #"+ruleModal.stt:"Thêm rule mới"}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div><label style={Lbl}>STT *</label><input type="number" style={{...Inp,width:"100%"}} value={ruleModal.stt} disabled={!!ruleModal._edit} onChange={e=>setRuleModal({...ruleModal,stt:e.target.value})}/></div>
              <div><label style={Lbl}>XML Type *</label>
                <select style={{...Inp,width:"100%"}} value={ruleModal.xml_type} onChange={e=>setRuleModal({...ruleModal,xml_type:e.target.value})}>
                  {Object.keys(XML_META).map(x=><option key={x}>{x}</option>)}
                  <option>Tiền giường</option>
                </select>
              </div>
              <div style={{gridColumn:"1/-1"}}><label style={Lbl}>Tên trường *</label><input style={{...Inp,width:"100%"}} value={ruleModal.ten_truong} onChange={e=>setRuleModal({...ruleModal,ten_truong:e.target.value})}/></div>
              <div style={{gridColumn:"1/-1"}}><label style={Lbl}>Mô tả *</label><textarea style={{...Inp,width:"100%",minHeight:60,resize:"vertical"}} value={ruleModal.mo_ta} onChange={e=>setRuleModal({...ruleModal,mo_ta:e.target.value})}/></div>
              <div><label style={Lbl}>Loại kiểm tra *</label>
                <select style={{...Inp,width:"100%"}} value={ruleModal.loai_kiem_tra} onChange={e=>setRuleModal({...ruleModal,loai_kiem_tra:e.target.value})}>
                  {Object.entries(CAT_CFG).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
                </select>
              </div>
              <div style={{display:"flex",gap:16,alignItems:"center",paddingTop:16}}>
                <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:C.dark,cursor:"pointer"}}>
                  <input type="checkbox" checked={!!ruleModal.ap_dung_his} onChange={e=>setRuleModal({...ruleModal,ap_dung_his:e.target.checked})}/> HIS
                </label>
                <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:C.dark,cursor:"pointer"}}>
                  <input type="checkbox" checked={!!ruleModal.ap_dung_nhap} onChange={e=>setRuleModal({...ruleModal,ap_dung_nhap:e.target.checked})}/> Nhập/Duyệt
                </label>
                <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:C.dark,cursor:"pointer"}}>
                  <input type="checkbox" checked={!!ruleModal.ap_dung_sau} onChange={e=>setRuleModal({...ruleModal,ap_dung_sau:e.target.checked})}/> Sau XML
                </label>
              </div>
            </div>
            <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:18}}>
              <button onClick={()=>setRuleModal(null)} style={{height:36,padding:"0 16px",borderRadius:9,border:`1.5px solid ${C.border}`,background:C.card,color:C.muted,fontWeight:600,fontSize:13,cursor:"pointer"}}>Huỷ</button>
              <button disabled={ruleSaving} onClick={async()=>{
                setRuleSaving(true);
                try{
                  const body={stt:parseInt(ruleModal.stt),xml_type:ruleModal.xml_type,ten_truong:ruleModal.ten_truong,mo_ta:ruleModal.mo_ta,loai_kiem_tra:ruleModal.loai_kiem_tra,ap_dung_his:!!ruleModal.ap_dung_his,ap_dung_nhap:!!ruleModal.ap_dung_nhap,ap_dung_sau:!!ruleModal.ap_dung_sau};
                  const url=ruleModal._edit?`/api/check-rules/${ruleModal.stt}`:"/api/check-rules";
                  const method=ruleModal._edit?"PUT":"POST";
                  const res=await apiFetch(url,{method,body:JSON.stringify(body)});
                  if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.message||JSON.stringify(e.errors||e));}
                  setRuleModal(null);fetchRules();fetchRuleStats();fetchModeCounts();
                }catch(e){alert("Lỗi: "+e.message);}
                setRuleSaving(false);
              }} style={{height:36,padding:"0 18px",borderRadius:9,border:"none",background:`linear-gradient(135deg,${C.orange},${C.terra})`,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",opacity:ruleSaving?.6:1}}>{ruleSaving?"Đang lưu...":"Lưu"}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

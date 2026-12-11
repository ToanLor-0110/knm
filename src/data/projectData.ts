export type BinCategory = 'organic' | 'recycle' | 'residual' | 'reject';
export type PreSortKind = 'drain-liquid' | 'dump-food';

export interface MemberRoleTimeline {
  phase: string;
  period: string;
  tasks: string;
}

export interface TeamMember {
  id: string;
  mssv: string;
  name: string;
  shortName: string;
  email: string;
  roleTitle: string;
  isLeader?: boolean;
  /** Thay null bằng './images/ten-thanh-vien.jpg' khi nhóm gắn ảnh chân dung thật */
  avatarUrl: string | null;
  tileBg: string;
  tileInk: string;
  badgeSoft: string;
  badgeInk: string;
  bio: string;
  strengths: string[];
  timelineTasks: MemberRoleTimeline[];
  meetingHighlights: string[];
}

export interface GanttTask {
  id: string;
  phase: string;
  taskName: string;
  assignees: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  completionPct: number;
}

export interface MeetingMinute {
  id: string;
  label: string;
  date: string;
  timeRange: string;
  location: string;
  goals: string[];
  photoUrl: string | null;
  photoAlt: string;
  photoPosition?: string;
  pdfUrl: string;
  pdfName: string;
  summary: string;
  workItems: {
    member: string;
    task: string;
    window: string;
    score?: string;
    outcome: string;
  }[];
}

export interface EvidenceGalleryItem {
  src: string;
  caption: string;
  tag: string;
  photoPosition?: string;
}

export interface WasteSampleItem {
  id: string;
  name: string;
  materialNote: string;
  category: BinCategory;
  rejectTone?: 'negative' | 'warning';
  binLabel: string;
  confidence: number;
  points: number;
  voiceGuidance: string;
  reminder: string;
  fillIncrement: number;
  preSort?: {
    kind: PreSortKind;
    step1Title: string;
    step1Detail: string;
    step1DurationMs: number;
    step2Title?: string;
    step2Detail?: string;
    step2DurationMs?: number;
    organicFillIncrement?: number;
    residualFillIncrement?: number;
  };
}

export const SITE_CONFIG = {
  university: 'Trường Đại học Khoa học tự nhiên, Đại học Quốc gia Thành phố Hồ Chí Minh',
  faculty: 'Khoa Công nghệ Thông tin (fit@hcmus)',
  course: 'Kỹ năng mềm',
  classCode: '26C01',
  semester: 'HK1-2627',
  instructor: 'Thầy Đặng Hoài Thương & Cô Lê Nguyễn Tường Nhi',
  groupCode: 'Nhóm 06',
  groupName: 'ba sáu sáu bảy',
  shortMark: '3667',
  projectTitle: 'Thùng Rác AI Phân Loại Thông Minh',
  projectWindow: '15/10/2026 – 03/12/2026',
  totalDays: 50,
  location: 'Khu tự học cơ sở Nguyễn Văn Cừ, Q.5, TP.HCM',
  /**
   * Các slot đường dẫn thật dễ cập nhật trước/sau khi nộp:
   * - youtubeEmbedUrl: Dán link YouTube (watch?v=..., youtu.be/... hoặc embed/...)
   * - sharedDriveUrl: Link Google Drive tổng hợp sản phẩm đồ án cho giảng viên xem
   * - signedContractDriveUrl: Link Google Drive thư mục nhóm & hợp đồng đã ký
   * - signedContractImageUrl: Đường dẫn ảnh scan hợp đồng (VD: './images/hop-dong-ky.jpg')
   * - productPhotoUrl / usagePhotoUrl: Thay bằng './images/...' và đặt flag Concept thành false khi có ảnh thật
   */
  youtubeEmbedUrl: '',
  sharedDriveUrl:
    'https://drive.google.com/drive/folders/1CUD2_tnFFZEo4Lze7_GCZodmIt79q5GX?usp=sharing',
  signedContractDriveUrl:
    'https://drive.google.com/drive/folders/1CUD2_tnFFZEo4Lze7_GCZodmIt79q5GX?usp=sharing',
  signedContractImageUrl: '',
  logoUrl: './assets/logo.png',
  productPhotoUrl: './images/model-01-front.jpg',
  isConceptProductPhoto: true,
  productPhotoCaption:
    'Mô hình cải tiến 3 cụm tách biệt (Concept Render) · Khay đổ nước thừa · Bảng Lưu ý · Trụ QR 30s / NFC',
  usagePhotoUrl: './images/model-04-top-45.jpg',
  isConceptUsagePhoto: true,
  usagePhotoCaption:
    'Góc nhìn 45° mô hình cải tiến: nắp Tái chế mở rộng an toàn dưới cụm Camera AI, tách biệt khay nước thừa và trụ QR/NFC (Concept Render)',
  posterUrl: './assets/poster.jpg',
  reportPdfUrl: './docs/cuon-bao-cao-cuoi-ky.pdf',
  /** Trang đọc báo cáo ngay trên web (không phụ thuộc cài đặt PDF của trình duyệt) */
  reportViewerUrl: '#/bao-cao',
};

export const MODEL_GALLERY = [
  {
    id: 'left-sensors',
    label: 'Cảm biến & Khay nước',
    src: './images/model-02-left-sensors.jpg',
    caption:
      'Góc hông trái mở tủ rút can nước thải rời và cửa kính quan sát cặp cảm biến hồng ngoại (IR) nằm ngang cùng cảm biến siêu âm.',
  },
  {
    id: 'rear-collection',
    label: 'Mặt sau 3 luồng',
    src: './images/model-03-rear-collection.jpg',
    caption:
      'Mặt sau với 3 cửa thu gom độc lập trên ray trượt (túi xám – xanh dương – xanh lá) và hộp mạch điện tử tách ẩm đặt trên cao.',
  },
  {
    id: 'top-45',
    label: 'Góc trên 45°',
    src: './images/model-04-top-45.jpg',
    caption:
      'Góc trên 45° xác nhận hành trình mở nắp Tái chế có khoảng hở an toàn, không chạm hay che tầm nhìn Camera AI.',
  },
  {
    id: 'front',
    label: 'Chính diện',
    src: './images/model-01-front.jpg',
    caption:
      'Mặt trước tổng thể mô hình cải tiến: 3 ngăn phân loại, bảng Lưu ý, khay Đổ nước thừa bên trái và trụ QR 30s / NFC bên phải.',
  },
] as const;

export function toYouTubeEmbedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : trimmed;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) return trimmed;
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : trimmed;
      }
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

export const WASTE_STATISTICS = [
  {
    figure: '72.341',
    unit: 'tấn/ngày',
    label: 'Lượng chất thải rắn sinh hoạt phát sinh mỗi ngày trên cả nước (năm 2025)',
    detail: 'Khu vực đô thị chiếm khoảng 54% và khu vực nông thôn chiếm khoảng 46%.',
    source: 'Cục Môi trường, Bộ Nông nghiệp và Môi trường',
    bgVar: 'var(--bin-organic-soft)',
    inkVar: 'var(--bin-organic-deep)',
  },
  {
    figure: '60%',
    unit: 'chôn lấp',
    label: 'Tỷ lệ rác thải sinh hoạt vẫn đang xử lý bằng hình thức chôn lấp',
    detail: 'Đốt rác phát điện mới đạt khoảng 15%, phần lớn rác phân loại chưa đồng bộ đầu ra.',
    source: 'Báo Tuổi Trẻ (số liệu cuối năm 2025)',
    bgVar: 'var(--bin-recycle-soft)',
    inkVar: 'var(--bin-recycle-deep)',
  },
  {
    figure: '3',
    unit: 'ngăn AI',
    label: 'Cấu trúc phân tách rõ ràng: Hữu cơ, Tái chế được tiếp nhận, Rác còn lại',
    detail: 'Thay thế mô hình ngăn chồng lấn bằng định hướng trực quan kèm mã QR khuyến khích.',
    source: 'Phân tích nguyên mẫu Nhóm 06',
    bgVar: 'var(--panel-dark)',
    inkVar: 'var(--panel-dark-ink)',
  },
];

export const BIN_COMPARTMENTS = [
  {
    id: 'organic' as const,
    name: 'Hữu cơ',
    subtitle: 'Rác thực phẩm & phân hủy sinh học',
    colorVar: 'var(--bin-organic)',
    softVar: 'var(--bin-organic-soft)',
    deepVar: 'var(--bin-organic-deep)',
    inkVar: 'var(--bin-organic-ink)',
    examples: 'Vỏ trái cây, cơm thừa, bã trà/cà phê, lá cây rụng trong khuôn viên trường.',
    aiRule: 'Ưu tiên hướng dẫn tách khỏi bao bì nhựa trước khi bỏ để không làm nhiễm bẩn luồng ủ phân hữu cơ.',
  },
  {
    id: 'recycle' as const,
    name: 'Tái chế',
    subtitle: 'Vật liệu được đơn vị thu gom tiếp nhận',
    colorVar: 'var(--bin-recycle)',
    softVar: 'var(--bin-recycle-soft)',
    deepVar: 'var(--bin-recycle-deep)',
    inkVar: 'var(--bin-recycle-ink)',
    examples: 'Chai nhựa PET rỗng sạch, lon nhôm nước giải khát, giấy vở và thùng carton khô.',
    aiRule: 'AI nhận diện vật thể, đối chiếu danh mục tiếp nhận tại địa điểm và nhắc đổ hết chất lỏng còn sót.',
  },
  {
    id: 'residual' as const,
    name: 'Rác còn lại',
    subtitle: 'Chất thải hỗn hợp không tái chế được',
    colorVar: 'var(--bin-residual)',
    softVar: 'var(--bin-residual-soft)',
    deepVar: 'var(--bin-residual-deep)',
    inkVar: 'var(--bin-residual-ink)',
    examples: 'Ly trà sữa dính đường sữa, hộp xốp dính dầu mỡ, vỏ bánh ghép màng nhôm, khăn giấy đã dùng.',
    aiRule: 'Chỉ tiếp nhận từng món rác nhỏ; không nhận túi rác đen buộc kín hoặc rác nguy hại sắc nhọn.',
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'do-thi-nam-phuong',
    mssv: '26127377',
    name: 'Đỗ Thị Nam Phương',
    shortName: 'Nam Phương',
    email: 'dtnphuong2639@clc.fitus.edu.vn',
    roleTitle: 'Nhóm trưởng · Mua thiết bị, Poster, Kịch bản & Phân vai',
    isLeader: true,
    avatarUrl: './assets/members/nam-phuong.jpg',
    tileBg: '#147b43',
    tileInk: '#ffffff',
    badgeSoft: 'var(--bin-organic-soft)',
    badgeInk: 'var(--bin-organic-deep)',
    bio: 'Điều phối tiến độ chung của Nhóm 06 qua 5 giai đoạn, trực tiếp phác thảo sơ đồ tư duy gốc, xây dựng phương án thu gom xử lý rác sau phân loại và biên soạn kịch bản quay phim thực tế.',
    strengths: [
      'Điều phối cuộc họp tuần & theo dõi tiến độ',
      'Phác thảo minh họa & thiết kế poster',
      'Kịch bản sản xuất video & tổng kết đánh giá',
    ],
    timelineTasks: [
      {
        phase: 'Lên ý tưởng & Khảo sát',
        period: '15/10 – 30/10',
        tasks: 'Phác họa, đồ nét, vẽ mindmap; quay video khảo sát; dẫn dắt người nghe và thuyết trình phần thực trạng.',
      },
      {
        phase: 'Báo cáo tiến độ & Cải tiến',
        period: '01/11 – 12/11',
        tasks: 'Xác định phương án thu gom và xử lý rác sau phân loại nhằm giải quyết điểm nghẽn đầu ra.',
      },
      {
        phase: 'Chế tạo & Sản xuất Video',
        period: '13/11 – 30/11',
        tasks: 'Mua thiết bị mô hình, làm poster; viết kịch bản, chuẩn bị đạo cụ/bối cảnh, phân vai, quay thực tế và thu âm.',
      },
      {
        phase: 'Báo cáo & Slide cuối kỳ',
        period: '13/11 – 03/12',
        tasks: 'Trình bày sản phẩm, đánh giá kết quả thực hiện từng thành viên và hoàn thiện slide công việc nhóm.',
      },
    ],
    meetingHighlights: [
      'Biên bản lần 2 (24/10): Dẫn dắt bài thuyết trình, làm rõ tính minh bạch của dự án (Đánh giá: 23,75%).',
      'Biên bản lần 3 (01/11): Đề xuất phương án xử lý đầu ra tách luồng rõ ràng cho từng ngăn chứa.',
      'Biên bản lần 4 (13/11): Hoàn thành phương án thu gom tối ưu (20%) và nhận phụ trách chính chế tạo prototype, mua vật tư.',
      'Biên bản lần 5 (30/11): Hoàn thiện nguyên mẫu prototype đúng hạn (20%) và nhận phụ trách Slide công việc các thành viên.',
    ],
  },
  {
    id: 'vu-minh-tuan',
    mssv: '26127493',
    name: 'Vũ Minh Tuấn',
    shortName: 'Minh Tuấn',
    email: 'vmtuan2622@clc.fitus.edu.vn',
    roleTitle: 'Website, Prototype, Poster & Thu âm',
    avatarUrl: './assets/members/minh-tuan.jpg',
    tileBg: '#1368ba',
    tileInk: '#ffffff',
    badgeSoft: 'var(--bin-recycle-soft)',
    badgeInk: 'var(--bin-recycle-deep)',
    bio: 'Chịu trách nhiệm nghiên cứu mô hình thị giác máy tính nhận diện phân loại rác, kiến trúc giao tiếp giữa bộ xử lý AI và vi điều khiển, đồng thời đồng thiết kế website quản lý nhóm.',
    strengths: [
      'Computer Vision nhận diện mẫu rác phổ biến',
      'Thiết kế cấu trúc & lập trình website nhóm',
      'Chế tạo prototype & trình bày vận hành kỹ thuật',
    ],
    timelineTasks: [
      {
        phase: 'Lên ý tưởng & Khảo sát',
        period: '15/10 – 30/10',
        tasks: 'Mua vật tư vẽ mindmap, soạn nội dung tổng quan và thuyết trình phần cấu tạo, nguyên lý vận hành thùng rác AI.',
      },
      {
        phase: 'Báo cáo tiến độ & Cải tiến',
        period: '01/11 – 12/11',
        tasks: 'Nghiên cứu cải tiến mô hình nhận diện phân loại rác, bổ sung nguyên tắc từ chối dự đoán khi thiếu độ tin cậy.',
      },
      {
        phase: 'Chế tạo & Sản xuất Video',
        period: '13/11 – 30/11',
        tasks: 'Thiết kế website, chế tạo prototype, làm poster; chốt kịch bản, quay thực tế và thu âm.',
      },
      {
        phase: 'Báo cáo & Slide cuối kỳ',
        period: '13/11 – 03/12',
        tasks: 'Soạn trang bìa, bìa lót, lời cảm ơn, bảng kế hoạch thực hiện; hoàn thiện slide tóm tắt và slide sản phẩm.',
      },
    ],
    meetingHighlights: [
      'Biên bản lần 2 (24/10): Trình bày mạch lạc cấu trúc và nguyên lý vận hành thùng rác AI (Đánh giá: 23,75%).',
      'Biên bản lần 3 (01/11): Chốt lộ trình kiểm thử 6–10 loại rác phổ biến và tiêu chí từ chối dự đoán.',
      'Biên bản lần 4 (13/11): Hoàn thành cải tiến hệ thống nhận diện phân loại rác (20%) và nhận chế tạo prototype chính, thiết kế poster.',
      'Biên bản lần 5 (30/11): Hoàn thiện sản phẩm prototype và poster đúng hạn (20%), đảm nhiệm Slide tóm tắt nội dung cuối kỳ.',
    ],
  },
  {
    id: 'phan-gia-toan',
    mssv: '26127469',
    name: 'Phan Gia Toàn',
    shortName: 'Gia Toàn',
    email: 'pgtoan2625@clc.fitus.edu.vn',
    roleTitle: 'Website, Prototype, Poster & Dựng video',
    avatarUrl: './assets/members/gia-toan.jpg',
    tileBg: '#17232e',
    tileInk: '#ffffff',
    badgeSoft: 'var(--bin-residual-soft)',
    badgeInk: 'var(--bin-residual-deep)',
    bio: 'Đảm nhiệm xây dựng phương án dự phòng sự cố phần cứng/môi trường ngoài trời, đồng thiết kế website, tham gia lắp ráp nguyên mẫu vật lý và trực tiếp hậu kỳ video giới thiệu sản phẩm.',
    strengths: [
      'Xây dựng phương án dự phòng sự cố kỹ thuật',
      'Thiết kế website & lắp ráp prototype vật lý',
      'Biên tập, cắt ghép và hoàn thiện hậu kỳ video',
    ],
    timelineTasks: [
      {
        phase: 'Lên ý tưởng & Khảo sát',
        period: '15/10 – 30/10',
        tasks: 'Tô màu minh họa mindmap và thuyết trình phần 4 về tính ổn định, điều kiện thực tế khi triển khai.',
      },
      {
        phase: 'Báo cáo tiến độ & Cải tiến',
        period: '01/11 – 12/11',
        tasks: 'Xây dựng phương án dự phòng: khi AI lỗi hoặc mất kết nối, thùng vẫn hoạt động ổn định như thùng thường.',
      },
      {
        phase: 'Chế tạo & Sản xuất Video',
        period: '13/11 – 30/11',
        tasks: 'Thiết kế website, chế tạo prototype, làm poster; chốt kịch bản, quay thực tế, thu âm và dựng video.',
      },
      {
        phase: 'Báo cáo & Slide cuối kỳ',
        period: '13/11 – 03/12',
        tasks: 'Thiết lập mục lục tự động, danh sách các hình trong cuốn báo cáo; phụ trách slide sản phẩm và slide minh chứng.',
      },
    ],
    meetingHighlights: [
      'Biên bản lần 2 (24/10): Giải thích ngắn gọn, đúng giờ về tính ổn định và khả năng triển khai thực tế (Đánh giá: 23,75%).',
      'Biên bản lần 3 (01/11): Đề xuất giấu bo mạch trong khoang khóa bảo vệ và thiết kế nắp mở thủ công dự phòng.',
      'Biên bản lần 4 (13/11): Hoàn thành phương án dự phòng sự cố toàn diện (20%) và nhận phụ trách xây dựng website, sản xuất video.',
      'Biên bản lần 5 (30/11): Hoàn thiện hệ thống website và video quảng bá sản phẩm (20%), đảm nhiệm Slide minh chứng thực hiện của nhóm.',
    ],
  },
  {
    id: 'dao-nguyen-anh-khoa',
    mssv: '26127217',
    name: 'Đào Nguyễn Anh Khoa',
    shortName: 'Anh Khoa',
    email: 'dnakhoa2607@clc.fitus.edu.vn',
    roleTitle: 'Prototype, Poster, Kịch bản phân cảnh & Thu âm',
    avatarUrl: './assets/members/anh-khoa.jpg',
    tileBg: '#1e6e58',
    tileInk: '#ffffff',
    badgeSoft: 'var(--bin-organic-soft)',
    badgeInk: 'var(--bin-organic-deep)',
    bio: 'Phụ trách xác định rõ ranh giới kỹ thuật cho ngăn rác còn lại/hỗn hợp để không triệt tiêu mục tiêu phân loại, trực tiếp quay khảo sát thực tế và viết đặt vấn đề cho báo cáo tổng kết.',
    strengths: [
      'Phân tích phạm vi ngăn rác còn lại & ngoại lệ',
      'Quay khảo sát thực tế & viết kịch bản phân cảnh',
      'Thuyết trình giá trị cộng đồng & tổng kết',
    ],
    timelineTasks: [
      {
        phase: 'Lên ý tưởng & Khảo sát',
        period: '15/10 – 30/10',
        tasks: 'Soạn nội dung mindmap, quay video khảo sát cộng đồng; thuyết trình phần 5 nhấn mạnh giá trị giáo dục.',
      },
      {
        phase: 'Báo cáo tiến độ & Cải tiến',
        period: '01/11 – 12/11',
        tasks: 'Xác định phạm vi và chức năng ngăn rác còn lại, loại bỏ túi rác đen lớn khỏi khoang nhận diện AI.',
      },
      {
        phase: 'Chế tạo & Sản xuất Video',
        period: '13/11 – 30/11',
        tasks: 'Chế tạo prototype, làm poster; viết kịch bản phân cảnh, quay thực tế và thu âm.',
      },
      {
        phase: 'Báo cáo & Slide cuối kỳ',
        period: '13/11 – 03/12',
        tasks: 'Biên soạn mục Đặt vấn đề, danh sách bảng; làm slide công việc thành viên, minh chứng và slide tổng kết.',
      },
    ],
    meetingHighlights: [
      'Biên bản lần 2 (24/10): Tổng kết vấn đề ý thức phân loại rác kết hợp cơ chế tích điểm thưởng (Đánh giá: 23,75%).',
      'Biên bản lần 3 (01/11): Chuẩn hóa danh mục tiếp nhận cho 3 ngăn để không bị chồng lấn giữa "Nhựa" và "Tái chế".',
      'Biên bản lần 4 (13/11): Hoàn thiện phạm vi ngăn rác hỗn hợp (20%) và nhận phụ làm prototype, làm website, thiết kế poster.',
      'Biên bản lần 5 (30/11): Hoàn thành đầy đủ đầu việc sản phẩm giai đoạn chế tạo (20%), nhận Slide công việc thành viên, minh chứng và tổng kết.',
    ],
  },
  {
    id: 'ho-gia-bao',
    mssv: '26127038',
    name: 'Hồ Gia Bảo',
    shortName: 'Gia Bảo',
    email: 'hgbao2631@clc.fitus.edu.vn',
    roleTitle: 'Mua thiết bị, Prototype & Quay thực tế',
    avatarUrl: './assets/members/gia-bao.jpg',
    tileBg: '#394450',
    tileInk: '#ffffff',
    badgeSoft: 'var(--bin-residual-soft)',
    badgeInk: 'var(--bin-residual-deep)',
    bio: 'Nghiên cứu hệ thống tuyên dương và tích điểm thưởng bằng mã QR nhằm thúc đẩy thói quen bỏ rác tự nguyện, tham gia chế tạo mô hình và phụ trách phần tóm tắt nội dung đề tài.',
    strengths: [
      'Thiết kế cơ chế tích điểm & quét mã QR 30 giây tự hủy',
      'Phân tích logic đám mây IoT & đồng bộ dữ liệu',
      'Biên soạn kịch bản chi tiết & tóm tắt đề tài',
    ],
    timelineTasks: [
      {
        phase: 'Lên ý tưởng & Khảo sát',
        period: '15/10 – 30/10',
        tasks: 'Tô màu mindmap; thuyết trình phần 3 về logic vận hành phần cứng và truyền dữ liệu lên máy chủ.',
      },
      {
        phase: 'Báo cáo tiến độ & Cải tiến',
        period: '01/11 – 12/11',
        tasks: 'Đánh giá tính cần thiết và hoàn thiện hệ thống tuyên dương, tích điểm khuyến khích người dùng tự nguyện.',
      },
      {
        phase: 'Chế tạo & Sản xuất Video',
        period: '13/11 – 30/11',
        tasks: 'Mua thiết bị mô hình, chế tạo prototype; chốt kịch bản và quay thực tế.',
      },
      {
        phase: 'Báo cáo & Slide cuối kỳ',
        period: '13/11 – 03/12',
        tasks: 'Viết kịch bản chi tiết, tóm tắt 1 trang A4 đề tài; phụ trách slide mở đầu và slide tài liệu tham khảo.',
      },
    ],
    meetingHighlights: [
      'Biên bản lần 1 (19/10): Hoàn thành tô màu mindmap đúng thời hạn và thống nhất chủ đề môi trường (Đánh giá: 20%).',
      'Biên bản lần 3 (01/11): Rút kinh nghiệm từ lần 2, hoàn thành chuẩn hóa cơ chế màn hình QR nhận thưởng.',
      'Biên bản lần 4 (13/11): Xây dựng hoàn chỉnh hệ thống tuyên dương, tích điểm tự nguyện (20%) và nhận phụ làm sản phẩm prototype.',
      'Biên bản lần 5 (30/11): Hoàn thiện hỗ trợ lắp ráp prototype đúng hạn (20%) và nhận phụ trách Slide mở đầu, Slide tài liệu tham khảo.',
    ],
  },
];

export const PROJECT_PHASES = [
  {
    name: 'Lên ý tưởng & Khảo sát',
    window: '15/10/2026 – 30/10/2026',
    duration: '16 ngày',
    status: 'Đã hoàn thành',
    summary: 'Khảo sát thực trạng rác thải 72.341 tấn/ngày, vẽ sơ đồ tư duy khổ lớn tại khu tự học và thuyết trình ý tưởng Thùng Rác AI.',
    tasks: [
      { task: 'Mua vật tư & soạn nội dung mindmap', owner: 'Vũ Minh Tuấn, Đào Nguyễn Anh Khoa', date: '15/10 – 19/10', pct: 100 },
      { task: 'Họp nhóm lần 1 & phác thảo, tô màu mindmap', owner: 'Đỗ Thị Nam Phương cùng cả nhóm', date: '19/10 – 21/10', pct: 100 },
      { task: 'Quay video khảo sát ý tưởng & họp lần 2', owner: 'Anh Khoa, Nam Phương & cả nhóm', date: '21/10 – 24/10', pct: 100 },
      { task: 'Thuyết trình mindmap trước lớp 26C01', owner: 'Cả nhóm 06', date: '30/10', pct: 100 },
    ],
  },
  {
    name: 'Báo cáo tiến độ & Cải tiến sản phẩm',
    window: '01/11/2026 – 12/11/2026',
    duration: '12 ngày',
    status: 'Đã hoàn thành',
    summary:
      'Họp lần 3 (01/11) thống nhất tinh chỉnh 3 ngăn tách biệt (loại bỏ chồng lấn Nhựa–Tái chế), bổ sung phương án dự phòng kỹ thuật, quy trình thu gom và hoàn thiện báo cáo tiến độ tuần (09/11 – 12/11).',
    tasks: [
      { task: 'Hoàn thiện AI nhận diện & nguyên tắc từ chối đoán bừa', owner: 'Vũ Minh Tuấn', date: '01/11 – 12/11', pct: 100 },
      { task: 'Xác định phạm vi ngăn hỗn hợp / rác còn lại', owner: 'Đào Nguyễn Anh Khoa', date: '01/11 – 12/11', pct: 100 },
      { task: 'Phương án thu gom & xử lý rác sau phân loại', owner: 'Đỗ Thị Nam Phương', date: '01/11 – 12/11', pct: 100 },
      { task: 'Phương án dự phòng sự cố & hệ thống QR thưởng', owner: 'Phan Gia Toàn, Hồ Gia Bảo', date: '01/11 – 12/11', pct: 100 },
    ],
  },
  {
    name: 'Chế tạo sản phẩm & Sản xuất Video',
    window: '13/11/2026 – 30/11/2026',
    duration: '18 ngày',
    status: 'Đã hoàn thành',
    summary: 'Lắp ráp nguyên mẫu thùng rác 3 ngăn tích hợp camera AI + màn hình QR, thiết kế poster, phát triển website quản lý nhóm và quay dựng phim ngắn.',
    tasks: [
      { task: 'Thiết kế & hoàn thiện Poster sản phẩm', owner: 'Nam Phương, Minh Tuấn, Gia Toàn, Anh Khoa', date: '13/11 – 24/11', pct: 100 },
      { task: 'Thiết kế & lập trình Website Nhóm 06', owner: 'Phan Gia Toàn, Vũ Minh Tuấn', date: '16/11 – 26/11', pct: 100 },
      { task: 'Chế tạo mô hình prototype Thùng Rác AI', owner: 'Gia Toàn, Minh Tuấn, Anh Khoa, Gia Bảo', date: '17/11 – 25/11', pct: 100 },
      { task: 'Viết kịch bản, quay thực tế, thu âm & dựng video', owner: 'Cả nhóm (dựng hậu kỳ: Phan Gia Toàn)', date: '21/11 – 30/11', pct: 100 },
    ],
  },
  {
    name: 'Biên soạn Cuốn báo cáo',
    window: '13/11/2026 – 03/12/2026',
    duration: '21 ngày',
    status: 'Đã hoàn thành',
    summary: 'Hoàn thiện báo cáo tổng kết chuẩn khoa CNTT gồm tóm tắt 1 trang A4, đặt vấn đề, kịch bản chi tiết, sản phẩm minh chứng và phụ lục biên bản.',
    tasks: [
      { task: 'Trang bìa, bìa lót, lời cảm ơn & kế hoạch thực hiện', owner: 'Vũ Minh Tuấn', date: '13/11 – 20/11', pct: 100 },
      { task: 'Đặt vấn đề, danh sách bảng & mục lục tự động', owner: 'Anh Khoa, Gia Toàn', date: '13/11 – 20/11', pct: 100 },
      { task: 'Kịch bản chi tiết & tóm tắt nội dung đề tài', owner: 'Hồ Gia Bảo', date: '13/11 – 20/11', pct: 100 },
      { task: 'Trình bày sản phẩm & đánh giá thành viên', owner: 'Đỗ Thị Nam Phương', date: '30/11 – 03/12', pct: 100 },
    ],
  },
  {
    name: 'Làm slide & Đánh giá cuối kỳ',
    window: '01/12/2026 – 03/12/2026',
    duration: '3 ngày',
    status: 'Đã hoàn thành',
    summary: 'Hoàn thiện bộ slide tổng kết đồ án, tổng hợp minh chứng thực hiện của từng thành viên và chốt đánh giá đóng góp cuối kỳ.',
    tasks: [
      { task: 'Slide mở đầu, tóm tắt, sản phẩm & tài liệu tham khảo', owner: 'Gia Bảo, Minh Tuấn, Gia Toàn', date: '01/12 – 02/12', pct: 100 },
      { task: 'Slide công việc thành viên, minh chứng & tổng kết', owner: 'Nam Phương, Anh Khoa, Gia Toàn', date: '01/12 – 02/12', pct: 100 },
      { task: 'Họp đánh giá thành viên cuối kỳ', owner: 'Cả nhóm 06', date: '03/12', pct: 100 },
    ],
  },
];

export const MEETING_MINUTES: MeetingMinute[] = [
  {
    id: 'lan-1',
    label: 'Biên bản họp lần 1',
    date: '19/10/2026',
    timeRange: '19h30 – 21h00',
    location: 'Họp trực tuyến qua Google Meet',
    goals: [
      'Lựa chọn thời gian bắt đầu thực hiện sơ đồ tư duy (mindmap).',
      'Phân công đầy đủ đầu việc phác thảo, soạn nội dung và tô màu cho từng thành viên.',
    ],
    photoUrl: './assets/meeting-1.jpg',
    photoAlt: 'Ảnh chụp màn hình buổi họp trực tuyến lần 1 ngày 19/10 của Nhóm 06 cùng biên bản phân công mindmap',
    pdfUrl: './docs/bien-ban-hop-lan-1.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 1 - 19.10).pdf',
    summary: 'Cả 5 thành viên thống nhất lịch vẽ mindmap từ 19/10 đến 21/10 và nhận đầu việc cụ thể ngay trong buổi họp.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Tô màu sơ đồ tư duy', window: '19/10 – 21/10', outcome: 'Dễ nhìn, phù hợp chủ đề môi trường' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Soạn nội dung cho mindmap', window: '19/10 – 21/10', outcome: 'Nội dung ngắn gọn và đầy đủ ý chính' },
      { member: 'Đỗ Thị Nam Phương', task: 'Phác thảo, vẽ chính mindmap', window: '19/10 – 21/10', outcome: 'Bố cục rõ nét, có tính sáng tạo' },
      { member: 'Phan Gia Toàn', task: 'Tô màu sơ đồ tư duy', window: '19/10 – 21/10', outcome: 'Hài hòa màu sắc theo các nhánh chủ đề' },
      { member: 'Vũ Minh Tuấn', task: 'Soạn nội dung cho mindmap', window: '19/10 – 21/10', outcome: 'Tổng hợp đầy đủ số liệu và ý tưởng AI' },
    ],
  },
  {
    id: 'lan-2',
    label: 'Biên bản họp lần 2',
    date: '24/10/2026',
    timeRange: '19h30 – 21h15',
    location: 'Họp trực tuyến qua Google Meet',
    goals: [
      'Đánh giá kết quả hoàn thiện mindmap của 5 thành viên (mỗi thành viên đạt 20%).',
      'Phân công chi tiết 5 phần thuyết trình và nội dung phỏng vấn trước lớp.',
    ],
    photoUrl: './assets/meeting-2.jpg',
    photoAlt: 'Ảnh chụp buổi họp nhóm lần 2 ngày 24/10 rà soát mindmap và phân công thuyết trình',
    pdfUrl: './docs/bien-ban-hop-lan-2.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 2 - 24.10).pdf',
    summary: 'Nghiệm thu hoàn thiện sản phẩm mindmap khổ lớn và phân chia rành mạch 5 phần thuyết trình từ đặt vấn đề đến giải pháp công nghệ.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Thuyết trình phần 3 (Logic hệ thống & đám mây)', window: '24/10 – 29/10', score: '20%', outcome: 'Phân tích số liệu, phần cứng và đám mây' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Thuyết trình phần 5 & phỏng vấn', window: '24/10 – 29/10', score: '20%', outcome: 'Nêu bật giá trị cộng đồng và chốt dự án' },
      { member: 'Đỗ Thị Nam Phương', task: 'Dẫn dắt người nghe, thuyết trình phần 1 & phỏng vấn', window: '24/10 – 29/10', score: '20%', outcome: 'Thu hút chú ý, làm rõ tính minh bạch' },
      { member: 'Phan Gia Toàn', task: 'Thuyết trình phần 4 & phỏng vấn', window: '24/10 – 29/10', score: '20%', outcome: 'Giải thích ngắn gọn tính ổn định và thực tế' },
      { member: 'Vũ Minh Tuấn', task: 'Thuyết trình phần 2 (Cấu trúc & vận hành AI)', window: '24/10 – 29/10', score: '20%', outcome: 'Làm rõ cấu tạo 3 ngăn và cơ chế nhận diện' },
    ],
  },
  {
    id: 'lan-3',
    label: 'Biên bản họp lần 3',
    date: '01/11/2026',
    timeRange: '19h30 – 21h30',
    location: 'Họp trực tuyến qua Google Meet',
    goals: [
      'Đánh giá chất lượng thuyết trình tuần trước của các thành viên.',
      'Phân công kế hoạch cải tiến ý tưởng Thùng Rác AI trước giai đoạn chế tạo prototype.',
    ],
    photoUrl: './assets/meeting-3.jpg',
    photoAlt: 'Ảnh chụp buổi họp nhóm lần 3 ngày 01/11 thảo luận cải tiến thiết kế 3 ngăn và phương án dự phòng',
    pdfUrl: './docs/bien-ban-hop-lan-3.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 3 - 01.11).pdf',
    summary: 'Cả nhóm thống nhất giải quyết 5 điểm nghẽn thực tế: cơ chế thưởng QR, giới hạn ngăn hỗn hợp, thu gom sau phân loại, dự phòng kỹ thuật và độ chính xác AI.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Hoàn thiện hệ thống tuyên dương, khuyến khích QR', window: '01/11 – 12/11', score: '5% (lần 2)', outcome: 'Tạo động lực bỏ rác đúng tự nguyện' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Xác định phạm vi và chức năng thùng rác hỗn hợp', window: '01/11 – 12/11', score: '23,75%', outcome: 'Chuẩn hóa ngăn rác còn lại, không nhận túi đen' },
      { member: 'Đỗ Thị Nam Phương', task: 'Phương án thu gom và xử lý rác sau phân loại', window: '01/11 – 12/11', score: '23,75%', outcome: 'Liên kết đúng luồng thu gom thực tế' },
      { member: 'Phan Gia Toàn', task: 'Xây dựng phương án dự phòng sự cố kỹ thuật', window: '01/11 – 12/11', score: '23,75%', outcome: 'Đảm bảo dùng như thùng thường khi lỗi AI' },
      { member: 'Vũ Minh Tuấn', task: 'Nghiên cứu hoàn thiện khả năng nhận diện của AI', window: '01/11 – 12/11', score: '23,75%', outcome: 'Cải tiến mô hình thị giác cho 6–10 loại phổ biến' },
    ],
  },
  {
    id: 'lan-4',
    label: 'Biên bản họp lần 4',
    date: '13/11/2026',
    timeRange: '11h00 – 14h30',
    location: 'Khu tự học Trường ĐH Khoa học tự nhiên, Đại học Quốc gia Thành phố Hồ Chí Minh',
    goals: [
      'Đánh giá kết quả hoàn thiện các đầu việc cải tiến ý tưởng Thùng Rác AI và báo cáo tiến độ (01/11 – 12/11).',
      'Phân công chi tiết giai đoạn chế tạo sản phẩm prototype, thiết kế poster, lập trình website và sản xuất video (13/11 – 30/11).',
    ],
    photoUrl: './assets/meeting-4.jpg',
    photoAlt: 'Ảnh chụp buổi họp nhóm lần 4 ngày 13/11 tại khu tự học: cả nhóm cắt ghép bìa carton làm prototype kết hợp rà soát nội dung trên laptop',
    photoPosition: '50% 24%',
    pdfUrl: './docs/bien-ban-hop-lan-4.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 4 - 13.11).pdf',
    summary: 'Cả 5 thành viên hoàn thành tốt công việc cải tiến và báo cáo tiến độ giai đoạn trước (đạt 20% mỗi người), đồng thời thống nhất phân công trọn vẹn giai đoạn làm poster, chế tạo prototype, website và video.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Phụ chế tạo sản phẩm prototype; mua vật tư; quay cảnh thực tế', window: '13/11 – 29/11', score: '20%', outcome: 'Đủ vật tư, hoàn thiện prototype và cảnh quay đúng hạn' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Phụ làm prototype, thiết kế poster; viết kịch bản phân cảnh, quay & thu âm', window: '13/11 – 29/11', score: '20%', outcome: 'Hoàn thiện prototype, poster, kịch bản và file thu âm' },
      { member: 'Đỗ Thị Nam Phương', task: 'Làm prototype chính, mua đồ dùng, thiết kế poster; viết kịch bản & phân vai', window: '13/11 – 29/11', score: '20%', outcome: 'Đủ vật tư, hoàn thiện prototype, poster và điều phối quay' },
      { member: 'Phan Gia Toàn', task: 'Thiết kế website nhóm, làm prototype, poster; quay phim & dựng hậu kỳ video', window: '13/11 – 30/11', score: '20%', outcome: 'Xây dựng hoàn chỉnh website nhóm và video sản phẩm' },
      { member: 'Vũ Minh Tuấn', task: 'Làm prototype chính, thiết kế website, thiết kế poster; quay & thu âm', window: '13/11 – 29/11', score: '20%', outcome: 'Hoàn thiện prototype, website, poster và bản thu thuyết minh' },
    ],
  },
  {
    id: 'lan-5',
    label: 'Biên bản họp lần 5',
    date: '30/11/2026',
    timeRange: '13h00 – 15h30',
    location: 'Khu tự học Trường ĐH Khoa học tự nhiên, Đại học Quốc gia Thành phố Hồ Chí Minh',
    goals: [
      'Nghiệm thu và đánh giá kết quả hoàn thành sản phẩm prototype, poster, website và video quảng bá (13/11 – 30/11).',
      'Phân công đầy đủ các hạng mục thiết kế bộ slide thuyết trình tổng kết cuối kỳ cho 5 thành viên (01/12 – 02/12).',
    ],
    photoUrl: null,
    photoAlt: '',
    pdfUrl: './docs/bien-ban-hop-lan-5.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 5 - 30.11).pdf',
    summary: 'Cả 5 thành viên hoàn thành tốt giai đoạn chế tạo prototype, poster, website và video (20% mỗi người), đồng thời chốt phân công chi tiết toàn bộ slide thuyết trình cuối kỳ.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Làm Slide mở đầu, Slide tài liệu tham khảo', window: '01/12 – 02/12', score: '20%', outcome: 'Hoàn thiện slide đúng thời hạn' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Làm Slide công việc thành viên, Slide minh chứng thực hiện của nhóm, Slide tổng kết', window: '01/12 – 02/12', score: '20%', outcome: 'Hoàn thiện slide đúng thời hạn' },
      { member: 'Đỗ Thị Nam Phương', task: 'Làm Slide trình bày công việc đã làm của các thành viên; rà soát phần đánh giá báo cáo', window: '01/12 – 02/12', score: '20%', outcome: 'Hoàn thiện slide và nội dung đánh giá đúng hạn' },
      { member: 'Phan Gia Toàn', task: 'Làm Slide trình bày sản phẩm, Slide minh chứng thực hiện của nhóm', window: '01/12 – 02/12', score: '20%', outcome: 'Hoàn thiện slide sản phẩm và minh chứng đúng hạn' },
      { member: 'Vũ Minh Tuấn', task: 'Làm Slide tóm tắt nội dung, Slide trình bày sản phẩm', window: '01/12 – 02/12', score: '20%', outcome: 'Hoàn thiện slide tóm tắt và sản phẩm đúng hạn' },
    ],
  },
  {
    id: 'lan-6',
    label: 'Biên bản họp lần 6',
    date: '03/12/2026',
    timeRange: '13h00 – 14h30',
    location: 'Khu tự học Trường ĐH Khoa học tự nhiên, Đại học Quốc gia Thành phố Hồ Chí Minh',
    goals: [
      'Nghiệm thu và đánh giá chất lượng hoàn thiện bộ Slide báo cáo cuối kỳ (01/12 – 02/12) cùng Cuốn báo cáo tổng kết.',
      'Họp đánh giá mức độ đóng góp cuối kỳ của từng thành viên và rà soát toàn bộ hồ sơ nộp môn Kỹ năng mềm.',
    ],
    photoUrl: null,
    photoAlt: '',
    pdfUrl: './docs/bien-ban-hop-lan-6.pdf',
    pdfName: 'BIÊN BẢN HỌP NHÓM (lần 6 - 03.12).pdf',
    summary: 'Nghiệm thu hoàn tất 100% bộ slide và cuốn báo cáo cuối kỳ, chốt bảng đánh giá đóng góp thành viên (20% mỗi người) và kiểm tra đủ hồ sơ Drive trước khi nộp.',
    workItems: [
      { member: 'Hồ Gia Bảo', task: 'Rà soát phần tóm tắt 1 trang A4, kịch bản và slide mở đầu/tài liệu tham khảo', window: '03/12', score: '20%', outcome: 'Slide hoàn thiện đúng hạn, nội dung thống nhất' },
      { member: 'Đào Nguyễn Anh Khoa', task: 'Kiểm tra danh sách bảng, đặt vấn đề và hợp nhất slide tổng kết', window: '03/12', score: '20%', outcome: 'Slide tổng hợp đủ minh chứng, khớp báo cáo' },
      { member: 'Đỗ Thị Nam Phương', task: 'Tổng hợp đánh giá thành viên cuối kỳ và kiểm tra thư mục Drive chia sẻ', window: '03/12', score: '20%', outcome: 'Đầy đủ hợp đồng, 6 biên bản và quyền truy cập Drive' },
      { member: 'Phan Gia Toàn', task: 'Kiểm tra mục lục tự động, danh sách hình, link video YouTube & website', window: '03/12', score: '20%', outcome: 'Mọi liên kết website, video hoạt động chính xác' },
      { member: 'Vũ Minh Tuấn', task: 'Rà soát trang bìa, poster và đóng gói bản PDF cuốn báo cáo hoàn chỉnh', window: '03/12', score: '20%', outcome: 'Hoàn chỉnh file PDF báo cáo theo đúng mục 3.9' },
    ],
  },
];

export const EVIDENCE_GALLERY: EvidenceGalleryItem[] = [
  {
    src: './assets/mindmap-1.jpg',
    caption: 'Cả nhóm thảo luận hoàn thiện các nhánh nội dung trên khổ giấy A0 tại khu tự học FIT@HCMUS.',
    tag: 'Vẽ mindmap',
  },
  {
    src: './assets/mindmap-3.jpg',
    caption: 'Phân công vẽ minh họa thực trạng chôn lấp ~60% và sơ đồ cấu tạo 3 ngăn thông minh.',
    tag: 'Minh họa ý tưởng',
  },
  {
    src: './assets/mindmap-5.jpg',
    caption: 'Tinh chỉnh câu chữ phần nguyên lý hoạt động mắt đọc AI, màn hình QR và loa hướng dẫn.',
    tag: 'Hoàn thiện nội dung',
  },
  {
    src: './assets/mindmap-4.jpg',
    caption: 'Kiểm tra lại toàn bộ bố cục màu sắc trên bản mindmap trước buổi thuyết trình tuần.',
    tag: 'Nghiệm thu nhóm',
  },
  {
    src: './assets/meeting-1.jpg',
    caption: 'Họp trực tuyến lần 1 (19/10): Chốt tiến độ mindmap và bảng phân công nhiệm vụ.',
    tag: 'Họp tuần',
  },
  {
    src: './assets/meeting-3.jpg',
    caption: 'Họp trực tuyến lần 3 (01/11): Đánh giá thuyết trình và phân công cải tiến prototype.',
    tag: 'Đánh giá cải tiến',
  },
  {
    src: './assets/meeting-4.jpg',
    caption: 'Họp nhóm lần 4 (13/11) tại khu tự học: cắt ghép mô hình prototype bìa carton và triển khai website, poster, video.',
    tag: 'Chế tạo prototype',
    photoPosition: '50% 24%',
  },
];

export const WASTE_SAMPLES: WasteSampleItem[] = [
  {
    id: 'chai-pet',
    name: 'Chai nhựa PET rỗng',
    materialNote: 'Nhựa PET trong suốt · Đã đổ hết nước',
    category: 'recycle',
    binLabel: 'Ngăn Tái chế (Xanh dương)',
    confidence: 96.4,
    points: 10,
    voiceGuidance: 'Phát hiện chai nhựa tái chế. Đang mở nắp ngăn xanh dương, bạn nhớ bóp gọn chai nhé.',
    reminder: 'Thuộc danh mục thu hồi tái chế chuẩn tại trường học. +10 điểm thưởng khi quét mã QR.',
    fillIncrement: 8,
  },
  {
    id: 'vo-chuoi',
    name: 'Vỏ chuối & thực phẩm thừa',
    materialNote: 'Chất hữu cơ phân hủy sinh học',
    category: 'organic',
    binLabel: 'Ngăn Hữu cơ (Xanh lá)',
    confidence: 94.8,
    points: 10,
    voiceGuidance: 'Phát hiện rác thực phẩm hữu cơ. Đang mở nắp ngăn xanh lá.',
    reminder: 'Tách riêng khỏi bao bì hoặc muỗng nhựa dùng một lần trước khi thả vào ngăn.',
    fillIncrement: 9,
  },
  {
    id: 'hop-xop',
    name: 'Hộp xốp dính dầu mỡ',
    materialNote: 'Polystyrene nhiễm bẩn thức ăn',
    category: 'residual',
    binLabel: 'Ngăn Rác còn lại (Xám đô thị)',
    confidence: 89.2,
    points: 5,
    voiceGuidance: 'Hộp xốp bẩn không thể tái chế. Đang mở nắp ngăn xám rác còn lại.',
    reminder: 'Nhựa xốp bám dầu mỡ làm hỏng mẻ nhựa tái chế nên được xếp vào luồng rác còn lại.',
    fillIncrement: 10,
  },
  {
    id: 'lon-nhom',
    name: 'Lon nhôm nước ngọt',
    materialNote: 'Kim loại nhôm · Sạch, khô',
    category: 'recycle',
    binLabel: 'Ngăn Tái chế (Xanh dương)',
    confidence: 97.5,
    points: 10,
    voiceGuidance: 'Phát hiện lon kim loại tái chế. Đang mở nắp ngăn xanh dương.',
    reminder: 'Kim loại nhôm có tỷ lệ thu hồi cao nhất trong nhóm vật liệu tái chế.',
    fillIncrement: 7,
  },
  {
    id: 'goi-snack',
    name: 'Vỏ snack nhiều lớp màng bạc',
    materialNote: 'Bao bì ghép màng nhôm – nhựa',
    category: 'residual',
    binLabel: 'Ngăn Rác còn lại (Xám đô thị)',
    confidence: 87.6,
    points: 5,
    voiceGuidance: 'Bao bì ghép nhiều lớp không thuộc nhóm tái chế địa phương. Đang mở ngăn xám.',
    reminder: 'Cấu trúc vật liệu đa lớp hiện chưa được cơ sở thu gom thông thường tiếp nhận tái chế.',
    fillIncrement: 6,
  },
  {
    id: 'giay-carton',
    name: 'Bìa carton & giấy vở khô',
    materialNote: 'Giấy sợi xenlulo · Không thấm nước',
    category: 'recycle',
    binLabel: 'Ngăn Tái chế (Xanh dương)',
    confidence: 93.1,
    points: 10,
    voiceGuidance: 'Phát hiện giấy khô tái chế. Đang mở nắp ngăn xanh dương.',
    reminder: 'Gấp phẳng hộp giấy để tăng sức chứa cho khoang thu gom.',
    fillIncrement: 8,
  },
  {
    id: 'pin-cu',
    name: 'Pin AA đã qua sử dụng',
    materialNote: 'Rác thải nguy hại điện tử',
    category: 'reject',
    rejectTone: 'negative',
    binLabel: 'Từ chối mở nắp · Luồng xử lý riêng',
    confidence: 91.2,
    points: 0,
    voiceGuidance: 'Cảnh báo rác thải nguy hại. Thùng rác không tiếp nhận pin, vui lòng đưa tới hộp thu hồi pin chuyên dụng.',
    reminder: 'Theo quy tắc an toàn, pin, bóng đèn và vật sắc nhọn không đưa vào ba ngăn sinh hoạt.',
    fillIncrement: 0,
  },
  {
    id: 'tui-den',
    name: 'Túi rác đen buộc kín',
    materialNote: 'Không nhìn thấy vật thể bên trong',
    category: 'reject',
    rejectTone: 'warning',
    binLabel: 'Chưa xác định · Cần mở túi',
    confidence: 42.0,
    points: 0,
    voiceGuidance: 'Camera không quan sát được bên trong túi kín. Xin mở túi và đưa từng món rác nhỏ trước mắt đọc.',
    reminder: 'Nguyên tắc an toàn AI: từ chối đoán bừa khi độ tin cậy thấp hoặc vật thể bị che khuất hoàn toàn.',
    fillIncrement: 0,
  },
  {
    id: 'ly-tra-sua',
    name: 'Ly trà sữa còn nước & ống hút',
    materialNote: 'Ly nhựa còn nước đá · Thành ly dính sữa/đường & ống hút',
    category: 'residual',
    binLabel: 'Đổ nước (Khay trái) → Ly bẩn & ống hút (Rác còn lại)',
    confidence: 93.6,
    points: 10,
    voiceGuidance:
      'Đã đổ sạch nước thừa tại khay bên trái. Vì thành ly vẫn dính đường sữa bẩn, AI mở nắp ngăn xám Rác còn lại cho vỏ ly và ống hút để bảo vệ mẻ nhựa tái chế sạch.',
    reminder:
      'Theo nguyên tắc bảo vệ 2 luồng sạch: đổ hết chất lỏng dư tại khay bên trái, sau đó vỏ ly trà sữa còn dính đường sữa cùng ống hút mặc định vào Ngăn Rác còn lại (Xám).',
    fillIncrement: 8,
    preSort: {
      kind: 'drain-liquid',
      step1Title: 'Bước 1/2 · Đổ sạch nước thừa tại khay trái',
      step1Detail:
        'Phát hiện ly trà sữa còn nước thừa. Vui lòng đổ hết chất lỏng tại khay ĐỔ NƯỚC THỪA bên trái; sau đó AI tự động mở Ngăn Rác còn lại cho vỏ ly dính sữa và ống hút.',
      step1DurationMs: 1850,
    },
  },
  {
    id: 'hop-com-thua',
    name: 'Hộp thức ăn còn cơm thừa',
    materialNote: 'Hộp nhựa/xốp còn thức ăn · Dính dầu mỡ',
    category: 'residual',
    binLabel: 'Đổ thức ăn (Hữu cơ) → Vỏ hộp (Rác còn lại)',
    confidence: 91.8,
    points: 10,
    voiceGuidance:
      'Đã tách thức ăn thừa vào ngăn Hữu cơ. Vỏ hộp dính dầu mỡ mặc định chuyển sang ngăn xám Rác còn lại để chống nhiễm chéo nhựa tái chế.',
    reminder:
      'Theo quy tắc an toàn chống nhiễm bẩn mẻ nhựa tái chế, vỏ hộp đựng đồ ăn đã dính dầu mỡ sau khi đổ thức ăn sẽ mặc định vào Ngăn Rác còn lại mà không cần quét lại.',
    fillIncrement: 8,
    preSort: {
      kind: 'dump-food',
      step1Title: 'Bước 1/2 · Đổ thức ăn thừa vào Ngăn Hữu cơ',
      step1Detail:
        'Phát hiện hộp còn thức ăn thừa! Đang mở tạm ngăn Hữu cơ (Xanh lá) để đổ bỏ thức ăn, sau đó tự động chuyển vỏ hộp dính dầu mỡ sang Ngăn Rác còn lại.',
      step1DurationMs: 2300,
      organicFillIncrement: 6,
    },
  },
];

export const REFERENCE_SOURCES = [
  {
    title: 'Báo Tuổi Trẻ · Phân loại rác tại nguồn: Đường đi của rác vẫn còn nhiều điểm nghẽn',
    url: 'https://tuoitre.vn/phan-loai-rac-tai-nguon-duong-di-cua-rac-van-con-nhieu-diem-nghen-100260828140758835.htm',
  },
  {
    title: 'VnEconomy · Phân loại rác tại nguồn: Cần gỡ điểm nghẽn hạ tầng và đầu ra',
    url: 'https://vneconomy.vn/phan-loai-rac-tai-nguon-can-go-diem-nghen-ha-tang-va-dau-ra.htm',
  },
  {
    title: 'BNEWS · Phân loại rác tại nguồn: Cần đồng bộ hạ tầng và khâu xử lý',
    url: 'https://bnews.vn/phan-loai-rac-tai-nguon-can-dong-bo-ha-tang-va-khau-xu-ly/434773.html',
  },
  {
    title: 'Bộ Nông nghiệp & Môi trường · Định hướng phân loại rác tại nguồn ở TP.HCM',
    url: 'https://en.mae.gov.vn/Pages/chi-tiet-tin-Eng.aspx?ItemID=9603',
  },
  {
    title: 'Video tham khảo mô hình thùng rác AI ứng dụng trường học',
    url: 'https://www.youtube.com/watch?v=Bc5jAMLuedM&t=162s',
  },
];

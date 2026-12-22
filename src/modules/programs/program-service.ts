/**
 * Church Programs, Activities, Fundraising & LPJ Accountability Service (Group E + C.Fundraising)
 */

export interface ChurchProgram {
  id: string;
  code: string;
  name: string;
  commission: string;
  picName: string;
  fundId: string;
  startDate: string;
  endDate: string;
  budgetPlanned: number;
  budgetApproved: number;
  actualSpent: number;
  status: "PLANNED" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  lpjStatus: "BELUM_ADA" | "DIAJUKAN" | "TERVERIFIKASI";
  lpjSummary?: string;
}

export interface FundraisingCampaign {
  id: string;
  title: string;
  fundId: string;
  targetAmount: number;
  collectedAmount: number;
  deadline: string;
  status: "AKTIF" | "TERCAPAI" | "SELESAI";
  donorCount: number;
  description: string;
}

const globalPrograms = globalThis as unknown as {
  __cfPrograms?: ChurchProgram[];
  __cfCampaigns?: FundraisingCampaign[];
};

const programs: ChurchProgram[] =
  globalPrograms.__cfPrograms ?? [
    {
      id: "PRG-001",
      code: "KEG-2026-NATAL",
      name: "Perayaan Natal Raya Jemaat & Bakti Sosial",
      commission: "PANITIA NATAL",
      picName: "Bpk. Daniel Kusuma",
      fundId: "FND-ACT",
      startDate: "2026-12-01",
      endDate: "2026-12-26",
      budgetPlanned: 25000000,
      budgetApproved: 25000000,
      actualSpent: 12500000,
      status: "ACTIVE",
      lpjStatus: "BELUM_ADA",
    },
    {
      id: "PRG-002",
      code: "KEG-2026-KKR",
      name: "Kebaktian Kebangunan Rohani & Pelawatan",
      commission: "IBADAH & PENGINJILAN",
      picName: "Pdt. Samuel Wijaya",
      fundId: "FND-GEN",
      startDate: "2026-11-10",
      endDate: "2026-12-05",
      budgetPlanned: 10000000,
      budgetApproved: 10000000,
      actualSpent: 8250000,
      status: "COMPLETED",
      lpjStatus: "DIAJUKAN",
      lpjSummary: "Seluruh bukti honorarium pembicara, konsumsi, dan sewa sound telah dilampirkan. Sisa dana Rp 1.750.000 dikembalikan ke Kas Umum.",
    },
    {
      id: "PRG-003",
      code: "KEG-2026-MISI",
      name: "Pengutusan Tim Misi & Obat Pos PI Pedalaman",
      commission: "KOMISI MISI",
      picName: "Ibu Ester Rahmawati",
      fundId: "FND-MIS",
      startDate: "2026-10-01",
      endDate: "2026-10-20",
      budgetPlanned: 15000000,
      budgetApproved: 15000000,
      actualSpent: 14800000,
      status: "COMPLETED",
      lpjStatus: "TERVERIFIKASI",
      lpjSummary: "LPJ diaudit Bendahara tanpa temuan selisih.",
    },
  ];

const campaigns: FundraisingCampaign[] =
  globalPrograms.__cfCampaigns ?? [
    {
      id: "CMP-001",
      title: "Pembangunan Gedung Lantai 2 & Ruang Sekolah Minggu",
      fundId: "FND-BLD",
      targetAmount: 250000000,
      collectedAmount: 140000000,
      deadline: "2027-08-31",
      status: "AKTIF",
      donorCount: 68,
      description: "Penggalangan dana terikat untuk perluasan ruang kelas anak & aula serbaguna.",
    },
    {
      id: "CMP-002",
      title: "Aksi Diakonia Natal — 200 Paket Sembako Lansia",
      fundId: "FND-DIA",
      targetAmount: 30000000,
      collectedAmount: 18500000,
      deadline: "2026-12-23",
      status: "AKTIF",
      donorCount: 41,
      description: "Program kepedulian sosial warga sekitar dan lansia prasejahtera.",
    },
  ];

globalPrograms.__cfPrograms = programs;
globalPrograms.__cfCampaigns = campaigns;

export class ProgramService {
  static listPrograms(): ChurchProgram[] {
    return [...programs];
  }

  static createProgram(input: {
    name: string;
    commission: string;
    picName: string;
    fundId: string;
    startDate: string;
    endDate: string;
    budgetPlanned: number;
  }): ChurchProgram {
    const idx = programs.length + 1;
    const item: ChurchProgram = {
      id: `PRG-${String(idx).padStart(3, "0")}`,
      code: `KEG-2026-${String(idx).padStart(3, "0")}`,
      name: input.name,
      commission: input.commission,
      picName: input.picName,
      fundId: input.fundId,
      startDate: input.startDate,
      endDate: input.endDate,
      budgetPlanned: input.budgetPlanned,
      budgetApproved: input.budgetPlanned,
      actualSpent: 0,
      status: "ACTIVE",
      lpjStatus: "BELUM_ADA",
    };
    programs.unshift(item);
    return item;
  }

  static submitLpj(programId: string, summary: string, actualSpent: number): ChurchProgram {
    const p = programs.find((item) => item.id === programId);
    if (!p) throw new Error(`Kegiatan '${programId}' tidak ditemukan.`);
    p.actualSpent = actualSpent;
    p.lpjSummary = summary;
    p.lpjStatus = "DIAJUKAN";
    p.status = "COMPLETED";
    return p;
  }

  static verifyLpj(programId: string): ChurchProgram {
    const p = programs.find((item) => item.id === programId);
    if (!p) throw new Error(`Kegiatan '${programId}' tidak ditemukan.`);
    p.lpjStatus = "TERVERIFIKASI";
    return p;
  }

  static listCampaigns(): FundraisingCampaign[] {
    return [...campaigns];
  }

  static createCampaign(input: {
    title: string;
    fundId: string;
    targetAmount: number;
    deadline: string;
    description: string;
  }): FundraisingCampaign {
    const item: FundraisingCampaign = {
      id: `CMP-${Date.now().toString(36).toUpperCase()}`,
      title: input.title,
      fundId: input.fundId,
      targetAmount: input.targetAmount,
      collectedAmount: 0,
      deadline: input.deadline,
      status: "AKTIF",
      donorCount: 0,
      description: input.description,
    };
    campaigns.unshift(item);
    return item;
  }
}

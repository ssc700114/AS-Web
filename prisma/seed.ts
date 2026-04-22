import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: "file:./prisma/dev.db" });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  const ampAdmin = await prisma.user.upsert({
    where: { email: "admin@ampol.co.kr" },
    update: {},
    create: {
      name: "엠폴 관리자",
      email: "admin@ampol.co.kr",
      password: await bcrypt.hash("Admin1234!", 10),
      role: "AMPOL_ADMIN",
      company: "엠폴",
      phone: "02-1234-5678",
    },
  });

  const ampStaff = await prisma.user.upsert({
    where: { email: "staff@ampol.co.kr" },
    update: {},
    create: {
      name: "김기술",
      email: "staff@ampol.co.kr",
      password: await bcrypt.hash("Staff1234!", 10),
      role: "AMPOL_STAFF",
      company: "엠폴",
      phone: "010-1111-2222",
    },
  });

  const site1 = await prisma.site.upsert({
    where: { code: "SITE-001" },
    update: {},
    create: {
      name: "한국은행 본점",
      code: "SITE-001",
      company: "한국은행",
      address: "서울특별시 중구 남대문로 39",
      phone: "02-759-4114",
      manager: "이담당",
    },
  });

  const site2 = await prisma.site.upsert({
    where: { code: "SITE-002" },
    update: {},
    create: {
      name: "서울시청",
      code: "SITE-002",
      company: "서울특별시",
      address: "서울특별시 중구 세종대로 110",
      phone: "02-120",
      manager: "박관리",
    },
  });

  const client1 = await prisma.user.upsert({
    where: { email: "manager@bank.co.kr" },
    update: {},
    create: {
      name: "이담당",
      email: "manager@bank.co.kr",
      password: await bcrypt.hash("Client1234!", 10),
      role: "CLIENT_ADMIN",
      company: "한국은행",
      phone: "010-3333-4444",
      siteId: site1.id,
    },
  });

  const asset1 = await prisma.asset.upsert({
    where: { id: "asset-001" },
    update: {},
    create: {
      id: "asset-001",
      name: "1층 로비 CCTV",
      category: "CCTV",
      manufacturer: "한화비전",
      model: "QNV-8080R",
      serialNo: "HW202301001",
      location: "1층 로비",
      status: "NORMAL",
      siteId: site1.id,
    },
  });

  const asset2 = await prisma.asset.upsert({
    where: { id: "asset-002" },
    update: {},
    create: {
      id: "asset-002",
      name: "지하주차장 NVR",
      category: "NVR",
      manufacturer: "다후아",
      model: "NVR608H-32",
      serialNo: "DA202302001",
      location: "지하 1층 방재실",
      status: "NORMAL",
      siteId: site1.id,
    },
  });

  await prisma.asset.upsert({
    where: { id: "asset-003" },
    update: {},
    create: {
      id: "asset-003",
      name: "정문 출입통제기",
      category: "ACCESS_CONTROL",
      manufacturer: "슈프리마",
      model: "BioStation2",
      serialNo: "SP202301005",
      location: "정문",
      status: "NORMAL",
      siteId: site1.id,
    },
  });

  const incident1 = await prisma.incident.upsert({
    where: { ticketNo: "AS-240101-1001" },
    update: {},
    create: {
      ticketNo: "AS-240101-1001",
      title: "1층 로비 CCTV 화면 끊김",
      description: "1층 로비 CCTV 화면이 간헐적으로 끊기는 현상이 발생하고 있습니다. 네트워크 문제인지 카메라 자체 문제인지 확인이 필요합니다.",
      priority: "HIGH",
      status: "COMPLETED",
      category: "FAILURE",
      siteId: site1.id,
      assetId: asset1.id,
      assigneeId: ampStaff.id,
      createdById: client1.id,
      scheduledDate: new Date("2024-01-03"),
      completedAt: new Date("2024-01-03"),
      resolution: "카메라 펌웨어 업데이트 및 네트워크 케이블 교체로 해결",
      signedBy: "이담당",
    },
  });

  await prisma.incident.upsert({
    where: { ticketNo: "AS-240115-2001" },
    update: {},
    create: {
      ticketNo: "AS-240115-2001",
      title: "NVR 저장 용량 부족",
      description: "지하주차장 NVR 저장 공간이 90% 이상 차서 알림이 발생하고 있습니다.",
      priority: "NORMAL",
      status: "IN_PROGRESS",
      category: "MAINTENANCE",
      siteId: site1.id,
      assetId: asset2.id,
      assigneeId: ampStaff.id,
      createdById: ampAdmin.id,
      scheduledDate: new Date("2024-01-20"),
    },
  });

  console.log("Seed completed!");
  console.log("계정 정보:");
  console.log("- 엠폴 관리자: admin@ampol.co.kr / Admin1234!");
  console.log("- 엠폴 직원: staff@ampol.co.kr / Staff1234!");
  console.log("- 고객사 관리자: manager@bank.co.kr / Client1234!");
}

main().catch(console.error).finally(() => prisma.$disconnect());

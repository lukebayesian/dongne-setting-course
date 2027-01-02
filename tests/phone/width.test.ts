// 휴대폰 폭에서 화면이 깨지지 않는지 진짜 브라우저로 확인한다. 먼저 npm run build를 하고 npm run test:phone으로 돌린다.
// 이 컴퓨터에 깔린 크롬이나 엣지를 쓰고, 서버는 키 없이 띄워 저장본만 읽는다. GenRank API는 부르지 않는다.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

/** 주소창과 메뉴를 뺀, 처음 열었을 때 실제로 보이는 크기 */
const PHONES = [
  { name: "작은 휴대폰", width: 320, height: 568 },
  { name: "안드로이드", width: 360, height: 640 },
  { name: "작은 아이폰", width: 375, height: 553 },
  { name: "아이폰", width: 390, height: 664 },
  { name: "큰 휴대폰", width: 430, height: 740 },
];
const COURSE = "/gg-suwon/wedding";

let server: ChildProcess;
let browser: Browser;
let base = "";

const freePort = () =>
  new Promise<number>((done) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => done(port));
    });
  });

async function launch(): Promise<Browser> {
  const failed: string[] = [];
  for (const channel of ["chrome", "msedge", undefined]) {
    try {
      return await chromium.launch({ channel });
    } catch (error) {
      failed.push(`${channel ?? "chromium"}: ${String(error).split("\n")[0]}`);
    }
  }
  throw new Error(`크롬이나 엣지를 찾지 못했습니다.\n${failed.join("\n")}`);
}

before(async () => {
  assert.ok(existsSync(".next/BUILD_ID"), "먼저 npm run build를 실행하세요");
  const port = await freePort();
  base = `http://localhost:${port}`;
  // 빈 값으로 두면 .env의 키를 읽지 않는다.
  const env = { ...process.env, GENRANK_API_KEY: "", NAVER_MAP_CLIENT_ID: "", NAVER_MAP_CLIENT_SECRET: "", POSTHOG_KEY: "", NEXT_PUBLIC_POSTHOG_KEY: "" };
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env, stdio: "ignore" });
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false)) break;
    assert.ok(i < 60, "서버가 켜지지 않습니다");
    await new Promise((done) => setTimeout(done, 500));
  }
  browser = await launch();
});

after(async () => {
  await browser?.close();
  server?.kill();
});

async function open(phone: (typeof PHONES)[number], path: string): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: phone.width, height: phone.height }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** 화면 폭을 넘는 요소. 접힌 내용과 화면 낭독기용 글은 뺀다. */
const tooWide = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll("body *")]
      .filter((el) => el.checkVisibility() && !el.closest(".sr-only, svg, .confetti"))
      .filter((el) => el.getBoundingClientRect().right > width + 1 || el.getBoundingClientRect().left < -1)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${el.textContent?.slice(0, 30)}`);
  });

/** 하단 메뉴에 가리지 않고 처음 화면에 다 보이는지 */
async function inFirstScreen(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  const tabbar = await page.locator(".tabbar").boundingBox();
  assert.ok(box && tabbar, `${selector}가 없습니다`);
  assert.ok(box.y >= 0 && box.y + box.height <= tabbar.y + 1, `${selector}의 아래쪽 ${Math.round(box.y + box.height)}이 보이는 높이 ${Math.round(tabbar.y)}을 넘습니다`);
}

const dates = (page: Page) => page.evaluate(() => [...new Set(document.body.innerText.match(/\d+월 \d+일 기준/g) ?? [])]);

describe("휴대폰 폭", { concurrency: 4 }, () => {
  const phone = PHONES[3];

  test("저장하고 업체 화면이 열릴 때까지 첫 화면이 바뀌지 않는다", async () => {
    const page = await open(phone, "/");
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/chuncheon/wedding**", async (route) => {
      await held;
      await route.continue();
    });
    await page.locator(".planner .primary").click();
    await page.getByText("코스를 열고 있어요").waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.locator(".notebook").count(), 0, "수첩으로 바뀌지 않는다");
    await inFirstScreen(page, ".planner .primary");
    release();
    await page.waitForURL("**/chuncheon/wedding");
    await page.locator("#go-my").waitFor();
    await page.goBack();
    await page.locator(".notebook").waitFor();
    await page.context().close();
  });

  test("어느 이벤트를 눌러도 처음부터 지난 일이 없고, 지난 날짜를 넣으면 알린다", async () => {
    const page = await open(phone, "/");
    for (const kind of await page.locator(".planner .kinds button").all()) {
      await kind.click();
      assert.equal(await page.locator(".timeline [data-past]").count(), 0, await kind.innerText());
    }
    await page.locator(".planner input[type=date]").fill("2026-12-01");
    await page.getByText("이미 지난 날짜예요").waitFor();
    await inFirstScreen(page, ".planner .primary");
    await page.context().close();
  });

  test("저장이 막힌 브라우저에서는 업체 화면에서도 저장되지 않았다고 알린다", async () => {
    const page = await open(phone, "/");
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("막힘", "QuotaExceededError");
      };
    });
    await page.locator(".planner .primary").click();
    await page.waitForURL("**/chuncheon/wedding");
    await page.locator(".savebar").getByText("저장할 수 없어요").waitFor();
    await page.waitForTimeout(4000);
    assert.ok(await page.locator(".savebar").getByText("저장할 수 없어요").isVisible(), "안내가 사라지지 않는다");
    await page.context().close();
  });

  for (const phone of PHONES) {
    test(`${phone.name} ${phone.width}px: 어느 화면도 옆으로 넘치지 않는다`, async () => {
      for (const path of ["/", COURSE, "/my"]) {
        const page = await open(phone, path);
        assert.deepEqual(await tooWide(page), [], path);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${path}가 옆으로 밀립니다`);
        await page.context().close();
      }
    });

    test(`${phone.name} ${phone.width}px: 홈에서 업체 확인과 비교로 이어지고 기준일이 하나다`, async () => {
      const page = await open(phone, "/");
      assert.equal((await dates(page)).length, 1, "홈의 기준일");

      const [check, compare] = [page.locator(".duo li:first-child a"), page.locator(".duo li:last-child a")];
      for (const link of [check, compare]) assert.ok((await link.boundingBox())!.height >= 44, "손가락으로 누를 만한 높이");

      const place = await check.getAttribute("href");
      await compare.click();
      const dialog = page.locator("dialog[open]");
      await dialog.waitFor();
      assert.ok((await dialog.locator("thead th").count()) >= 2, "후보를 나란히 비교한다");
      assert.match(await dialog.innerText(), /웨딩 촬영/);
      assert.match(await dialog.innerText(), /확인됨|확인 안 됨|미확인/);
      assert.deepEqual(await tooWide(page), [], "비교 창");
      await dialog.getByRole("button", { name: "닫기" }).click();
      await page.waitForFunction(() => {
        const step = document.querySelector(".step:has(button[aria-expanded=true])")?.getBoundingClientRect();
        return step && step.top >= 0 && step.top < innerHeight / 2;
      });
      assert.equal((await dates(page)).length, 1, "코스의 기준일");

      await page.goto(base + place, { waitUntil: "networkidle" });
      assert.match(place!, /^\/place\//);
      assert.deepEqual(await tooWide(page), [], "업체 화면");
      assert.equal((await dates(page)).length, 1, "업체 화면의 기준일");
      await page.context().close();
    });

    test(`${phone.name} ${phone.width}px: 저장하고 다시 오면 남은 날과 다음 할 일이 먼저 보인다`, async () => {
      const page = await open(phone, "/");
      const field = page.locator(".planner input[type=date]");
      const date = await field.inputValue();
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/, "날짜가 미리 적혀 있다");
      await page.locator(".planner .primary").click();
      await page.waitForURL("**/chuncheon/wedding");

      await page.goto(base, { waitUntil: "networkidle" });
      assert.equal(await page.locator(".when input").inputValue(), date, "저장한 날짜");
      assert.equal(await page.locator(".notebook > .todo > li").count(), 7, "할 일 7가지");
      assert.match(await page.locator(".dday").innerText(), /^D-\d+$/);
      for (const selector of [".dday", ".focus .what", ".focus .primary"]) await inFirstScreen(page, selector);
      assert.ok(!(await page.locator(".saved-list").isVisible()), "저장한 코스는 한 줄로 접혀 있다");
      await page.locator(".shelf summary").click();
      assert.deepEqual(await tooWide(page), [], "펼친 수첩");
      await page.context().close();
    });

    test(`${phone.name} ${phone.width}px: 첫 화면에 동네, 날짜, 버튼이 함께 보이고 통계는 아래에 있다`, async () => {
      const page = await open(phone, "/");
      for (const selector of ["h1", ".place", ".planner .kinds", ".planner input[type=date]", ".planner .primary"]) await inFirstScreen(page, selector);
      assert.ok((await page.locator(".nationwide").boundingBox())!.y > (await page.locator(".planner .primary").boundingBox())!.y);
      await page.context().close();
    });

    test(`${phone.name} ${phone.width}px: 코스 맨 위의 지금 할 일로 전화, 지도, 질문 복사를 바로 쓴다`, async () => {
      const page = await open(phone, COURSE);
      const now = page.locator(".now");
      assert.match((await now.locator("a.primary").getAttribute("href"))!, /^https:\/\/map\.naver\.com\/p\/search\//);
      assert.match((await now.locator("a.chip").getAttribute("href"))!, /^https:\/\/map\.kakao\.com\//);
      for (const button of await now.locator(".row > *, a.primary").all()) assert.ok((await button.boundingBox())!.height >= 44, "손가락으로 누를 만한 높이");
      await inFirstScreen(page, ".now .what");
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await now.getByText("질문 복사").click();
      await now.getByText("복사 완료").waitFor();
      assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^안녕하세요\. .+에 문의드립니다\./);
      // 고르고, 문의하고, 예약하면 다음 단계로 넘어간다.
      const first = await now.locator(".what").innerText();
      await now.getByText("여기로 고르기").click();
      assert.match(await now.locator(".what").innerText(), /문의하기$/);
      await now.getByText("문의했어요").click();
      assert.match(await now.locator(".what").innerText(), /예약하기$/);
      await now.getByText("예약했어요").click();
      await now.getByText("여기로 고르기").waitFor();
      assert.notEqual(await now.locator(".what").innerText(), first);
      assert.deepEqual(await tooWide(page), [], "지금 할 일");
      await page.context().close();
    });
  }
});

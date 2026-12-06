<!-- 右侧栏财经日历面板：品牌/地区矢量圆标领航，精简三值对比层级，点击任意事件即刻切换图表并标出垂直线。 -->
<script setup lang="ts">
import {
  BaseEmptyState,
  BaseTabs,
  MARKET_BADGE_SVG_URLS,
  resolveKnownBrandLogoUrl,
  SidePanelHeader,
  SymbolAvatar,
  type SymbolLogoInput,
} from "@363045841yyt/klinechart";
import { computed, onMounted, ref, shallowRef } from "vue";
import type { SuperchartOpenOptions } from "../quick-start";
import {
  type CalendarEventItem,
  FALLBACK_CALENDAR_ITEMS,
  fetchFinancialCalendar,
} from "./hub-client";

type FilterId = "all" | "earnings" | "dividend" | "macro";

const FILTER_TABS: ReadonlyArray<{ id: FilterId; label: string }> = [
  { id: "all", label: "全部" },
  { id: "earnings", label: "财报" },
  { id: "dividend", label: "分红" },
  { id: "macro", label: "宏观" },
];

const props = defineProps<{
  onOpenSuperchart: (opts: SuperchartOpenOptions) => Promise<boolean>;
}>();

const activeFilter = ref<FilterId>("all");
const items = shallowRef<ReadonlyArray<CalendarEventItem>>(FALLBACK_CALENDAR_ITEMS);

onMounted(async () => {
  items.value = await fetchFinancialCalendar();
});

const filteredItems = computed(() => {
  if (activeFilter.value === "all") return items.value;
  return items.value.filter((ev) => ev.kind === activeFilter.value);
});

const groupedByDate = computed(() => {
  const map = new Map<string, CalendarEventItem[]>();
  for (const ev of filteredItems.value) {
    const bucket = map.get(ev.date) ?? [];
    bucket.push(ev);
    map.set(ev.date, bucket);
  }
  return [...map.entries()].map(([date, events]) => ({ date, events }));
});

function eventAvatar(ev: CalendarEventItem): SymbolLogoInput {
  if (ev.kind === "macro") {
    const badgeUrl =
      ev.country === "CN"
        ? MARKET_BADGE_SVG_URLS.cn
        : ev.country === "US"
          ? MARKET_BADGE_SVG_URLS.us
          : MARKET_BADGE_SVG_URLS.crypto;
    return {
      symbol: ev.country,
      name: ev.name,
      exchange: ev.exchange,
      source: ev.source,
      logoUrl: badgeUrl,
    };
  }
  return {
    symbol: ev.symbol,
    name: ev.name,
    exchange: ev.exchange,
    source: ev.source,
    logoUrl: resolveKnownBrandLogoUrl(ev.symbol),
  };
}

function selectEvent(ev: CalendarEventItem): void {
  void props.onOpenSuperchart({
    symbol: ev.symbol,
    source: ev.source,
    exchange: ev.exchange,
    period: "D",
    gotoDate: ev.date,
    eventLabel: `${ev.date} ${ev.title.slice(0, 10)}`,
    forceReplace: true,
  });
}
</script>

<template>
  <section class="calendar-panel" aria-label="财经日历">
    <SidePanelHeader title="财经日历" :count="filteredItems.length" />

    <div class="calendar-panel__tabs">
      <BaseTabs v-model="activeFilter" :tabs="FILTER_TABS" aria-label="财经日历分类" />
    </div>

    <BaseEmptyState v-if="groupedByDate.length === 0" size="compact">
      当前分类暂无近期重磅日程
    </BaseEmptyState>

    <div v-else class="calendar-panel__scroll">
      <section v-for="group in groupedByDate" :key="group.date" class="calendar-date-group">
        <div class="calendar-date-group__header">{{ group.date }}</div>
        <ul class="calendar-date-group__list">
          <li v-for="ev in group.events" :key="ev.id" class="calendar-item">
            <button type="button" class="calendar-item__btn" @click="selectEvent(ev)">
              <SymbolAvatar class="calendar-item__avatar" :symbol="eventAvatar(ev)" size="sm" />
              <div class="calendar-item__body">
                <div class="calendar-item__top">
                  <span class="calendar-item__dot" :class="`is-${ev.kind}`" aria-hidden="true" />
                  <span class="calendar-item__title">{{ ev.title }}</span>
                  <span class="calendar-item__time">{{ ev.timeLabel }}</span>
                </div>
                <div class="calendar-item__stats">
                  <span>实 <strong>{{ ev.actual }}</strong></span>
                  <span>预 {{ ev.estimate }}</span>
                  <span>前 {{ ev.previous }}</span>
                </div>
              </div>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

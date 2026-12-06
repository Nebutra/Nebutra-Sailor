<!-- 右侧栏财经日历面板：通栏无卡片，点击任意财报/分红/宏观事件即刻切换图表并标出事件垂直线。 -->
<script setup lang="ts">
import { BaseEmptyState, BaseTabs, SidePanelHeader } from "@363045841yyt/klinechart";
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

function kindLabel(kind: CalendarEventItem["kind"]): string {
  if (kind === "earnings") return "财报";
  if (kind === "dividend") return "分红";
  return "宏观";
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
              <div class="calendar-item__top">
                <span class="calendar-item__tag" :class="`is-${ev.kind}`">
                  {{ kindLabel(ev.kind) }}
                </span>
                <span class="calendar-item__sym">{{ ev.symbol }} · {{ ev.name }}</span>
                <span class="calendar-item__time">{{ ev.timeLabel }}</span>
              </div>
              <div class="calendar-item__title">{{ ev.title }}</div>
              <div class="calendar-item__stats">
                <span>公布/状态：<strong>{{ ev.actual }}</strong></span>
                <span>预期：{{ ev.estimate }}</span>
                <span>前值：{{ ev.previous }}</span>
              </div>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

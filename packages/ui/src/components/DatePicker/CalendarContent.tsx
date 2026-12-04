import { useId } from "react";

import { Box, Divider, HStack, Stack } from "#styled-system/jsx";

import { useIsMobile } from "../../hooks";
import { FieldContext } from "../../primitives/field";
import { Button } from "../Buttons";
import { type ButtonGroupContextProps, ButtonPropsProvider } from "../Buttons/buttonPropsContext";
import { usePickerPopupContext } from "../popup";
import { TimeField } from "../TimeField";
import { DatePickerDayView } from "./DayView";
import { DatePickerGridView, DatePickerViewControl } from "./GridView";
import * as Parts from "./parts";
import type { CalendarMode, CalendarProps } from "./types";
import { useCalendarContext } from "./useCalendar";

const calendarButtonProps: ButtonGroupContextProps = {
  size: "xs",
  variant: "plain",
  colorPalette: "neutral",
};

/** The calendar body every root renders: the grids, the presets and the clear button. */
export const CalendarContent = ({ props }: { props: CalendarProps<CalendarMode> }) => {
  const { clearable, clearLabel = "Clear" } = props;
  const timeLabelId = useId();
  const timeLabel = ("timeLabel" in props && props.timeLabel) || "Time";
  const hourCycle = "hourCycle" in props ? props.hourCycle : undefined;
  const presets = "presets" in props ? props.presets : undefined;
  const showPresets = "showPresets" in props ? (props.showPresets ?? true) : true;
  const popup = usePickerPopupContext();
  const calendar = useCalendarContext();
  const { numOfMonths, readOnly, disabled, view } = calendar;
  const isMobile = useIsMobile();
  const hasPresets = showPresets && !readOnly && presets && presets.length > 0;
  const clearButton = clearable && !readOnly && (
    <Parts.ClearTrigger
      type="button"
      hidden={calendar.value.length === 0}
      onClick={(event) => {
        if (!event.defaultPrevented && calendar.interactive) {
          calendar.clear(event.nativeEvent, { focusCell: true });
        }
      }}
      render={
        <Button
          variant="outline"
          disabled={disabled}
          width={hasPresets ? undefined : "full"}
        />
      }
    >
      {clearLabel}
    </Parts.ClearTrigger>
  );

  return (
    <Parts.Content
      {...(popup.inline && { role: "application" })}
      aria-label="calendar"
    >
      <ButtonPropsProvider value={calendarButtonProps}>
        <Box
          display="flex"
          flexDirection={isMobile ? "column" : "row"}
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap="3"
        >
          {hasPresets && (
            <>
              <Stack gap="0.5">
                {clearButton}
                {presets.map((preset) => (
                  <Parts.PresetTrigger
                    key={preset.value}
                    type="button"
                    onClick={(event) => {
                      if (!event.defaultPrevented) {
                        calendar.selectPreset(preset.value, event.nativeEvent);
                      }
                    }}
                    render={<Button disabled={disabled} />}
                  >
                    {preset.label}
                  </Parts.PresetTrigger>
                ))}
              </Stack>
              <Divider
                orientation={isMobile ? "horizontal" : "vertical"}
                alignSelf="stretch"
                height="auto"
              />
            </>
          )}
          <Stack
            gap="3"
            flex="1"
          >
            {view === "day" && (
              <Parts.View data-view="day">
                <DatePickerViewControl
                  view="day"
                  endLabel={numOfMonths > 1}
                />

                <HStack
                  gap="5"
                  alignItems="flex-start"
                >
                  {Array.from({ length: numOfMonths }, (_, i) => (
                    <DatePickerDayView
                      key={i}
                      monthOffset={i}
                    />
                  ))}
                </HStack>
              </Parts.View>
            )}

            {view === "month" && <DatePickerGridView view="month" />}
            {view === "year" && <DatePickerGridView view="year" />}

            {calendar.timed && (
              <HStack
                justifyContent="space-between"
                gap="3"
              >
                <Parts.TimeLabel id={timeLabelId}>{timeLabel}</Parts.TimeLabel>
                <FieldContext value={null}>
                  <TimeField
                    aria-labelledby={timeLabelId}
                    size="sm"
                    value={calendar.time}
                    hourCycle={hourCycle}
                    locale={props.locale}
                    disabled={disabled}
                    readOnly={readOnly}
                    onValueChange={(time) => calendar.setTime(time)}
                  />
                </FieldContext>
              </HStack>
            )}

            {!hasPresets && clearButton}
          </Stack>
        </Box>
      </ButtonPropsProvider>
    </Parts.Content>
  );
};

package com.ahmadhafi.saitamacoach;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.OutcomeReceiver;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Real Android Health Connect Data Reader & Native Aggregator (Phase 04).
 *
 * Uses official Android Platform HealthConnectManager (API 34+ / Android 14+)
 * with zero external Maven dependencies, pagination support, native cumulative
 * aggregation (preventing double-counting), and strict zero-PII logging.
 */
public final class HealthConnectDataReader {

    private static final int DEFAULT_PAGE_SIZE = 500;
    private static final int MAX_PAGES = 10;
    private static final long QUERY_TIMEOUT_SECONDS = 15L;

    private HealthConnectDataReader() {
        // Utility class
    }

    public static String listDetectedDataOriginsJson(Context context, Executor executor) {
        JSONObject out = new JSONObject();
        try {
            if (Build.VERSION.SDK_INT < 34) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_PLATFORM_API_REQUIRED");
                out.put("origins", new JSONArray());
                return out.toString();
            }
            return Api34Reader.listDetectedDataOriginsJson(context, executor);
        } catch (Throwable t) {
            try {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_READ_FAILED");
                out.put("origins", new JSONArray());
            } catch (Throwable ignored) {
                // Ignore
            }
            return out.toString();
        }
    }

    public static String readRecordsJson(Context context, Executor executor, String requestJson) {
        JSONObject out = new JSONObject();
        try {
            if (Build.VERSION.SDK_INT < 34) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_PLATFORM_API_REQUIRED");
                out.put("records", new JSONArray());
                return out.toString();
            }
            return Api34Reader.readRecordsJson(context, executor, requestJson);
        } catch (Throwable t) {
            try {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_READ_FAILED");
                out.put("records", new JSONArray());
            } catch (Throwable ignored) {
                // Ignore
            }
            return out.toString();
        }
    }

    public static String aggregateMetricsJson(Context context, Executor executor, String requestJson) {
        JSONObject out = new JSONObject();
        try {
            if (Build.VERSION.SDK_INT < 34) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_PLATFORM_API_REQUIRED");
                return out.toString();
            }
            return Api34Reader.aggregateMetricsJson(context, executor, requestJson);
        } catch (Throwable t) {
            try {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_AGGREGATE_FAILED");
            } catch (Throwable ignored) {
                // Ignore
            }
            return out.toString();
        }
    }

    @TargetApi(34)
    private static final class Api34Reader {

        static String listDetectedDataOriginsJson(Context context, Executor executor) throws Exception {
            JSONObject out = new JSONObject();
            android.health.connect.HealthConnectManager mgr = getManager(context);
            if (mgr == null) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_UNAVAILABLE");
                out.put("origins", new JSONArray());
                return out.toString();
            }

            Instant end = Instant.now();
            Instant start = end.minusSeconds(30L * 24L * 3600L);
            Set<String> origins = new HashSet<>();

            if (hasPerm(context, android.health.connect.HealthPermissions.READ_STEPS)) {
                collectOrigins(mgr, executor, android.health.connect.datatypes.StepsRecord.class, start, end, origins);
            }
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_HEART_RATE)) {
                collectOrigins(mgr, executor, android.health.connect.datatypes.HeartRateRecord.class, start, end, origins);
            }
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_SLEEP)) {
                collectOrigins(mgr, executor, android.health.connect.datatypes.SleepSessionRecord.class, start, end, origins);
            }
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_ACTIVE_CALORIES_BURNED)) {
                collectOrigins(mgr, executor, android.health.connect.datatypes.ActiveCaloriesBurnedRecord.class, start, end, origins);
            }
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_WEIGHT)) {
                collectOrigins(mgr, executor, android.health.connect.datatypes.WeightRecord.class, start, end, origins);
            }

            JSONArray arr = new JSONArray();
            for (String pkg : origins) {
                arr.put(pkg);
            }
            out.put("ok", true);
            out.put("origins", arr);
            return out.toString();
        }

        private static <T extends android.health.connect.datatypes.Record> void collectOrigins(
            android.health.connect.HealthConnectManager mgr,
            Executor executor,
            Class<T> clazz,
            Instant start,
            Instant end,
            Set<String> origins
        ) {
            try {
                List<T> records = readAllPages(mgr, executor, clazz, start, end, null, 200, 3);
                for (T rec : records) {
                    if (rec.getMetadata() != null && rec.getMetadata().getDataOrigin() != null) {
                        String pkg = rec.getMetadata().getDataOrigin().getPackageName();
                        if (pkg != null && !pkg.trim().isEmpty()) {
                            origins.add(pkg.trim());
                        }
                    }
                }
            } catch (Throwable ignored) {
                // Skip individual record type if denied or unavailable
            }
        }

        static String aggregateMetricsJson(Context context, Executor executor, String requestJson) throws Exception {
            JSONObject out = new JSONObject();
            android.health.connect.HealthConnectManager mgr = getManager(context);
            if (mgr == null) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_UNAVAILABLE");
                return out.toString();
            }

            JSONObject req = new JSONObject(requestJson != null ? requestJson : "{}");
            Instant start = Instant.parse(req.getString("startTime"));
            Instant end = Instant.parse(req.getString("endTime"));
            List<String> sourcePackages = parseStringArray(req.optJSONArray("sourcePackages"));

            android.health.connect.TimeInstantRangeFilter range =
                new android.health.connect.TimeInstantRangeFilter.Builder()
                    .setStartTime(start)
                    .setEndTime(end)
                    .build();

            JSONObject metrics = new JSONObject();
            Set<String> allOrigins = new HashSet<>();

            // 1. Steps total (native deduplicated Health Connect aggregate)
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_STEPS)) {
                android.health.connect.AggregateRecordsResponse<Long> resp = runAggregate(
                    mgr,
                    executor,
                    range,
                    android.health.connect.datatypes.StepsRecord.STEPS_COUNT_TOTAL,
                    sourcePackages
                );
                Long val = resp != null ? resp.get(android.health.connect.datatypes.StepsRecord.STEPS_COUNT_TOTAL) : null;
                metrics.put("stepsTotal", val != null ? val : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.StepsRecord.STEPS_COUNT_TOTAL, allOrigins);
            } else {
                metrics.put("stepsTotal", JSONObject.NULL);
            }

            // 2. Active calories total (Energy.getInCalories() / 1000.0 -> kcal, NEVER added to totalCalories)
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_ACTIVE_CALORIES_BURNED)) {
                android.health.connect.AggregateRecordsResponse<android.health.connect.datatypes.units.Energy> resp = runAggregate(
                    mgr,
                    executor,
                    range,
                    android.health.connect.datatypes.ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL,
                    sourcePackages
                );
                android.health.connect.datatypes.units.Energy energy =
                    resp != null ? resp.get(android.health.connect.datatypes.ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL) : null;
                metrics.put("activeCaloriesKcal", energy != null ? Math.round((energy.getInCalories() / 1000.0) * 100.0) / 100.0 : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, allOrigins);
            } else {
                metrics.put("activeCaloriesKcal", JSONObject.NULL);
            }

            // 3. Total calories total (strictly separate from activeCaloriesKcal)
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_TOTAL_CALORIES_BURNED)) {
                android.health.connect.AggregateRecordsResponse<android.health.connect.datatypes.units.Energy> resp = runAggregate(
                    mgr,
                    executor,
                    range,
                    android.health.connect.datatypes.TotalCaloriesBurnedRecord.ENERGY_TOTAL,
                    sourcePackages
                );
                android.health.connect.datatypes.units.Energy energy =
                    resp != null ? resp.get(android.health.connect.datatypes.TotalCaloriesBurnedRecord.ENERGY_TOTAL) : null;
                metrics.put("totalCaloriesKcal", energy != null ? Math.round((energy.getInCalories() / 1000.0) * 100.0) / 100.0 : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.TotalCaloriesBurnedRecord.ENERGY_TOTAL, allOrigins);
            } else {
                metrics.put("totalCaloriesKcal", JSONObject.NULL);
            }

            // 4. Distance total (meters)
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_DISTANCE)) {
                android.health.connect.AggregateRecordsResponse<android.health.connect.datatypes.units.Length> resp = runAggregate(
                    mgr,
                    executor,
                    range,
                    android.health.connect.datatypes.DistanceRecord.DISTANCE_TOTAL,
                    sourcePackages
                );
                android.health.connect.datatypes.units.Length dist =
                    resp != null ? resp.get(android.health.connect.datatypes.DistanceRecord.DISTANCE_TOTAL) : null;
                metrics.put("distanceMeters", dist != null ? Math.round(dist.getInMeters() * 100.0) / 100.0 : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.DistanceRecord.DISTANCE_TOTAL, allOrigins);
            } else {
                metrics.put("distanceMeters", JSONObject.NULL);
            }

            // 5. Heart Rate Avg / Min / Max
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_HEART_RATE)) {
                android.health.connect.AggregateRecordsRequest.Builder<Long> hrBuilder =
                    new android.health.connect.AggregateRecordsRequest.Builder<Long>(range)
                        .addAggregationType(android.health.connect.datatypes.HeartRateRecord.BPM_AVG)
                        .addAggregationType(android.health.connect.datatypes.HeartRateRecord.BPM_MIN)
                        .addAggregationType(android.health.connect.datatypes.HeartRateRecord.BPM_MAX);
                addOriginFilters(hrBuilder, sourcePackages);
                android.health.connect.AggregateRecordsResponse<Long> resp = runAggregateRequest(mgr, executor, hrBuilder.build());
                Long avg = resp != null ? resp.get(android.health.connect.datatypes.HeartRateRecord.BPM_AVG) : null;
                Long min = resp != null ? resp.get(android.health.connect.datatypes.HeartRateRecord.BPM_MIN) : null;
                Long max = resp != null ? resp.get(android.health.connect.datatypes.HeartRateRecord.BPM_MAX) : null;
                metrics.put("heartRateAvgBpm", avg != null ? avg : JSONObject.NULL);
                metrics.put("heartRateMinBpm", min != null ? min : JSONObject.NULL);
                metrics.put("heartRateMaxBpm", max != null ? max : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.HeartRateRecord.BPM_AVG, allOrigins);
            } else {
                metrics.put("heartRateAvgBpm", JSONObject.NULL);
                metrics.put("heartRateMinBpm", JSONObject.NULL);
                metrics.put("heartRateMaxBpm", JSONObject.NULL);
            }

            // 6. Sleep duration total (ms -> minutes)
            if (hasPerm(context, android.health.connect.HealthPermissions.READ_SLEEP)) {
                android.health.connect.AggregateRecordsResponse<Long> resp = runAggregate(
                    mgr,
                    executor,
                    range,
                    android.health.connect.datatypes.SleepSessionRecord.SLEEP_DURATION_TOTAL,
                    sourcePackages
                );
                Long ms = resp != null ? resp.get(android.health.connect.datatypes.SleepSessionRecord.SLEEP_DURATION_TOTAL) : null;
                metrics.put("sleepDurationMinutes", ms != null ? Math.round((ms / 60000.0) * 10.0) / 10.0 : JSONObject.NULL);
                addAggregateOrigins(resp, android.health.connect.datatypes.SleepSessionRecord.SLEEP_DURATION_TOTAL, allOrigins);
            } else {
                metrics.put("sleepDurationMinutes", JSONObject.NULL);
            }

            JSONArray originsArr = new JSONArray();
            for (String pkg : allOrigins) {
                originsArr.put(pkg);
            }

            out.put("ok", true);
            out.put("startTime", start.toString());
            out.put("endTime", end.toString());
            out.put("metrics", metrics);
            out.put("dataOrigins", originsArr);
            return out.toString();
        }

        static String readRecordsJson(Context context, Executor executor, String requestJson) throws Exception {
            JSONObject out = new JSONObject();
            android.health.connect.HealthConnectManager mgr = getManager(context);
            if (mgr == null) {
                out.put("ok", false);
                out.put("errorCode", "HEALTH_CONNECT_UNAVAILABLE");
                out.put("records", new JSONArray());
                return out.toString();
            }

            JSONObject req = new JSONObject(requestJson != null ? requestJson : "{}");
            Instant start = Instant.parse(req.getString("startTime"));
            Instant end = Instant.parse(req.getString("endTime"));
            List<String> requestedTypes = parseStringArray(req.optJSONArray("metricTypes"));
            List<String> sourcePackages = parseStringArray(req.optJSONArray("sourcePackages"));
            Set<String> typeSet = new HashSet<>(requestedTypes);
            boolean readAll = typeSet.isEmpty();

            JSONArray recordsArr = new JSONArray();

            if ((readAll || typeSet.contains("steps")) && hasPerm(context, android.health.connect.HealthPermissions.READ_STEPS)) {
                List<android.health.connect.datatypes.StepsRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.StepsRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.StepsRecord r : list) {
                    JSONObject obj = baseIntervalRecord("steps", r.getCount(), "count", r, r.getMetadata());
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("heart_rate")) && hasPerm(context, android.health.connect.HealthPermissions.READ_HEART_RATE)) {
                List<android.health.connect.datatypes.HeartRateRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.HeartRateRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.HeartRateRecord r : list) {
                    int idx = 0;
                    for (android.health.connect.datatypes.HeartRateRecord.HeartRateSample sample : r.getSamples()) {
                        JSONObject obj = baseInstantMetaRecord(
                            "heart_rate",
                            sample.getBeatsPerMinute(),
                            "bpm",
                            sample.getTime(),
                            r.getMetadata(),
                            String.valueOf(idx++)
                        );
                        if (obj != null) recordsArr.put(obj);
                    }
                }
            }

            if ((readAll || typeSet.contains("resting_heart_rate")) && hasPerm(context, android.health.connect.HealthPermissions.READ_RESTING_HEART_RATE)) {
                List<android.health.connect.datatypes.RestingHeartRateRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.RestingHeartRateRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.RestingHeartRateRecord r : list) {
                    JSONObject obj = baseInstantMetaRecord("resting_heart_rate", r.getBeatsPerMinute(), "bpm", r.getTime(), r.getMetadata(), null);
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("hrv_rmssd")) && hasPerm(context, android.health.connect.HealthPermissions.READ_HEART_RATE_VARIABILITY)) {
                List<android.health.connect.datatypes.HeartRateVariabilityRmssdRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.HeartRateVariabilityRmssdRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.HeartRateVariabilityRmssdRecord r : list) {
                    JSONObject obj = baseInstantMetaRecord("hrv_rmssd", r.getHeartRateVariabilityMillis(), "ms", r.getTime(), r.getMetadata(), null);
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("sleep_duration") || typeSet.contains("sleep_stage"))
                && hasPerm(context, android.health.connect.HealthPermissions.READ_SLEEP)) {
                List<android.health.connect.datatypes.SleepSessionRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.SleepSessionRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.SleepSessionRecord r : list) {
                    double sessionMin = Math.max(0.0, (r.getEndTime().toEpochMilli() - r.getStartTime().toEpochMilli()) / 60000.0);
                    JSONObject sessionObj = baseIntervalRecord("sleep_duration", sessionMin, "min", r, r.getMetadata());
                    if (sessionObj != null) {
                        JSONObject meta = new JSONObject();
                        meta.put("hasStages", r.getStages() != null && !r.getStages().isEmpty());
                        sessionObj.put("metadata", meta);
                        recordsArr.put(sessionObj);
                    }
                    if (r.getStages() != null) {
                        int stIdx = 0;
                        for (android.health.connect.datatypes.SleepSessionRecord.Stage st : r.getStages()) {
                            double stageMin = Math.max(0.0, (st.getEndTime().toEpochMilli() - st.getStartTime().toEpochMilli()) / 60000.0);
                            JSONObject stObj = baseCustomIntervalRecord(
                                "sleep_stage",
                                stageMin,
                                "min",
                                st.getStartTime(),
                                st.getEndTime(),
                                r.getMetadata(),
                                "stage_" + (stIdx++)
                            );
                            if (stObj != null) {
                                JSONObject stMeta = new JSONObject();
                                stMeta.put("stageType", mapSleepStageType(st.getType()));
                                stMeta.put("isAwake", isAwakeStage(st.getType()));
                                if (r.getMetadata() != null && r.getMetadata().getId() != null) {
                                    stMeta.put("sessionId", r.getMetadata().getId());
                                }
                                stObj.put("metadata", stMeta);
                                recordsArr.put(stObj);
                            }
                        }
                    }
                }
            }

            if ((readAll || typeSet.contains("active_calories")) && hasPerm(context, android.health.connect.HealthPermissions.READ_ACTIVE_CALORIES_BURNED)) {
                List<android.health.connect.datatypes.ActiveCaloriesBurnedRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.ActiveCaloriesBurnedRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.ActiveCaloriesBurnedRecord r : list) {
                    double kcal = r.getEnergy().getInCalories() / 1000.0;
                    JSONObject obj = baseIntervalRecord("active_calories", kcal, "kcal", r, r.getMetadata());
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("total_calories")) && hasPerm(context, android.health.connect.HealthPermissions.READ_TOTAL_CALORIES_BURNED)) {
                List<android.health.connect.datatypes.TotalCaloriesBurnedRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.TotalCaloriesBurnedRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.TotalCaloriesBurnedRecord r : list) {
                    double kcal = r.getEnergy().getInCalories() / 1000.0;
                    JSONObject obj = baseIntervalRecord("total_calories", kcal, "kcal", r, r.getMetadata());
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("distance")) && hasPerm(context, android.health.connect.HealthPermissions.READ_DISTANCE)) {
                List<android.health.connect.datatypes.DistanceRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.DistanceRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.DistanceRecord r : list) {
                    JSONObject obj = baseIntervalRecord("distance", r.getDistance().getInMeters(), "m", r, r.getMetadata());
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("weight")) && hasPerm(context, android.health.connect.HealthPermissions.READ_WEIGHT)) {
                List<android.health.connect.datatypes.WeightRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.WeightRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.WeightRecord r : list) {
                    double kg = r.getWeight().getInGrams() / 1000.0;
                    JSONObject obj = baseInstantMetaRecord("weight", kg, "kg", r.getTime(), r.getMetadata(), null);
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("body_fat")) && hasPerm(context, android.health.connect.HealthPermissions.READ_BODY_FAT)) {
                List<android.health.connect.datatypes.BodyFatRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.BodyFatRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.BodyFatRecord r : list) {
                    JSONObject obj = baseInstantMetaRecord("body_fat", r.getPercentage().getValue(), "%", r.getTime(), r.getMetadata(), null);
                    if (obj != null) recordsArr.put(obj);
                }
            }

            if ((readAll || typeSet.contains("oxygen_saturation")) && hasPerm(context, android.health.connect.HealthPermissions.READ_OXYGEN_SATURATION)) {
                List<android.health.connect.datatypes.OxygenSaturationRecord> list = readAllPages(
                    mgr, executor, android.health.connect.datatypes.OxygenSaturationRecord.class, start, end, sourcePackages, DEFAULT_PAGE_SIZE, MAX_PAGES
                );
                for (android.health.connect.datatypes.OxygenSaturationRecord r : list) {
                    JSONObject obj = baseInstantMetaRecord("oxygen_saturation", r.getPercentage().getValue(), "%", r.getTime(), r.getMetadata(), null);
                    if (obj != null) recordsArr.put(obj);
                }
            }

            out.put("ok", true);
            out.put("records", recordsArr);
            return out.toString();
        }

        private static android.health.connect.HealthConnectManager getManager(Context context) {
            if (context == null) return null;
            Object svc = context.getSystemService(Context.HEALTHCONNECT_SERVICE);
            return svc instanceof android.health.connect.HealthConnectManager
                ? (android.health.connect.HealthConnectManager) svc
                : null;
        }

        private static boolean hasPerm(Context context, String permission) {
            return context != null && context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
        }

        private static List<String> parseStringArray(JSONArray arr) {
            List<String> list = new ArrayList<>();
            if (arr == null) return list;
            for (int i = 0; i < arr.length(); i++) {
                String v = arr.optString(i, "").trim();
                if (!v.isEmpty()) list.add(v);
            }
            return list;
        }

        private static <T> void addOriginFilters(
            android.health.connect.AggregateRecordsRequest.Builder<T> builder,
            List<String> sourcePackages
        ) {
            if (sourcePackages == null) return;
            for (String pkg : sourcePackages) {
                builder.addDataOriginsFilter(
                    new android.health.connect.datatypes.DataOrigin.Builder().setPackageName(pkg).build()
                );
            }
        }

        private static <T> android.health.connect.AggregateRecordsResponse<T> runAggregate(
            android.health.connect.HealthConnectManager mgr,
            Executor executor,
            android.health.connect.TimeInstantRangeFilter range,
            android.health.connect.datatypes.AggregationType<T> type,
            List<String> sourcePackages
        ) {
            android.health.connect.AggregateRecordsRequest.Builder<T> builder =
                new android.health.connect.AggregateRecordsRequest.Builder<T>(range)
                    .addAggregationType(type);
            addOriginFilters(builder, sourcePackages);
            return runAggregateRequest(mgr, executor, builder.build());
        }

        private static <T> android.health.connect.AggregateRecordsResponse<T> runAggregateRequest(
            android.health.connect.HealthConnectManager mgr,
            Executor executor,
            android.health.connect.AggregateRecordsRequest<T> request
        ) {
            final CountDownLatch latch = new CountDownLatch(1);
            final AtomicReference<android.health.connect.AggregateRecordsResponse<T>> ref = new AtomicReference<>();
            mgr.aggregate(
                request,
                executor,
                new OutcomeReceiver<android.health.connect.AggregateRecordsResponse<T>, android.health.connect.HealthConnectException>() {
                    @Override
                    public void onResult(android.health.connect.AggregateRecordsResponse<T> result) {
                        ref.set(result);
                        latch.countDown();
                    }

                    @Override
                    public void onError(android.health.connect.HealthConnectException error) {
                        latch.countDown();
                    }
                }
            );
            try {
                latch.await(QUERY_TIMEOUT_SECONDS, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            return ref.get();
        }

        private static <T> void addAggregateOrigins(
            android.health.connect.AggregateRecordsResponse<T> resp,
            android.health.connect.datatypes.AggregationType<T> type,
            Set<String> target
        ) {
            if (resp == null) return;
            try {
                Set<android.health.connect.datatypes.DataOrigin> origins = resp.getDataOrigins(type);
                if (origins != null) {
                    for (android.health.connect.datatypes.DataOrigin origin : origins) {
                        if (origin != null && origin.getPackageName() != null && !origin.getPackageName().trim().isEmpty()) {
                            target.add(origin.getPackageName().trim());
                        }
                    }
                }
            } catch (Throwable ignored) {
                // Safe fallback
            }
        }

        private static <T extends android.health.connect.datatypes.Record> List<T> readAllPages(
            android.health.connect.HealthConnectManager mgr,
            Executor executor,
            Class<T> clazz,
            Instant start,
            Instant end,
            List<String> sourcePackages,
            int pageSize,
            int maxPages
        ) {
            List<T> all = new ArrayList<>();
            long pageToken = -1L;
            int pages = 0;

            android.health.connect.TimeInstantRangeFilter range =
                new android.health.connect.TimeInstantRangeFilter.Builder()
                    .setStartTime(start)
                    .setEndTime(end)
                    .build();

            while (pages < maxPages) {
                android.health.connect.ReadRecordsRequestUsingFilters.Builder<T> builder =
                    new android.health.connect.ReadRecordsRequestUsingFilters.Builder<T>(clazz)
                        .setTimeRangeFilter(range)
                        .setPageSize(pageSize)
                        .setAscending(true);
                if (pageToken > 0L) {
                    builder.setPageToken(pageToken);
                }
                if (sourcePackages != null) {
                    for (String pkg : sourcePackages) {
                        builder.addDataOrigins(
                            new android.health.connect.datatypes.DataOrigin.Builder().setPackageName(pkg).build()
                        );
                    }
                }

                final CountDownLatch latch = new CountDownLatch(1);
                final AtomicReference<android.health.connect.ReadRecordsResponse<T>> ref = new AtomicReference<>();
                mgr.readRecords(
                    builder.build(),
                    executor,
                    new OutcomeReceiver<android.health.connect.ReadRecordsResponse<T>, android.health.connect.HealthConnectException>() {
                        @Override
                        public void onResult(android.health.connect.ReadRecordsResponse<T> result) {
                            ref.set(result);
                            latch.countDown();
                        }

                        @Override
                        public void onError(android.health.connect.HealthConnectException error) {
                            latch.countDown();
                        }
                    }
                );

                try {
                    if (!latch.await(QUERY_TIMEOUT_SECONDS, TimeUnit.SECONDS)) {
                        break;
                    }
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                    break;
                }

                android.health.connect.ReadRecordsResponse<T> resp = ref.get();
                if (resp == null || resp.getRecords() == null) {
                    break;
                }
                all.addAll(resp.getRecords());
                pages++;

                long next = resp.getNextPageToken();
                if (next <= 0L || next == pageToken) {
                    break;
                }
                pageToken = next;
            }
            return all;
        }

        private static JSONObject baseIntervalRecord(
            String metricType,
            double value,
            String unit,
            android.health.connect.datatypes.IntervalRecord record,
            android.health.connect.datatypes.Metadata meta
        ) {
            return baseCustomIntervalRecord(metricType, value, unit, record.getStartTime(), record.getEndTime(), meta, null);
        }

        private static JSONObject baseCustomIntervalRecord(
            String metricType,
            double value,
            String unit,
            Instant start,
            Instant end,
            android.health.connect.datatypes.Metadata meta,
            String suffix
        ) {
            try {
                if (meta == null || meta.getDataOrigin() == null) return null;
                String pkg = meta.getDataOrigin().getPackageName();
                if (pkg == null || pkg.trim().isEmpty()) return null;

                JSONObject obj = new JSONObject();
                obj.put("metricType", metricType);
                obj.put("value", value);
                obj.put("unit", unit);
                obj.put("startTime", start.toString());
                obj.put("endTime", end.toString());
                obj.put("measurementTimestamp", end.toString());
                obj.put("sourceApplication", pkg.trim());
                obj.put("connectionMethod", "health_connect");
                obj.put("dataQuality", mapRecordingQuality(meta.getRecordingMethod()));

                String deviceLabel = formatDeviceLabel(meta.getDevice());
                if (deviceLabel != null) {
                    obj.put("sourceDevice", deviceLabel);
                }
                if (meta.getId() != null && !meta.getId().isEmpty()) {
                    obj.put("externalRecordId", suffix != null ? meta.getId() + ":" + suffix : meta.getId());
                }
                return obj;
            } catch (Throwable ignored) {
                return null;
            }
        }

        private static JSONObject baseInstantMetaRecord(
            String metricType,
            double value,
            String unit,
            Instant time,
            android.health.connect.datatypes.Metadata meta,
            String suffix
        ) {
            return baseCustomIntervalRecord(metricType, value, unit, time, time, meta, suffix);
        }

        private static String mapRecordingQuality(int recordingMethod) {
            if (recordingMethod == android.health.connect.datatypes.Metadata.RECORDING_METHOD_AUTOMATICALLY_RECORDED
                || recordingMethod == android.health.connect.datatypes.Metadata.RECORDING_METHOD_ACTIVELY_RECORDED) {
                return "verified";
            }
            if (recordingMethod == android.health.connect.datatypes.Metadata.RECORDING_METHOD_MANUAL_ENTRY) {
                return "estimated";
            }
            return "unknown";
        }

        private static String formatDeviceLabel(android.health.connect.datatypes.Device dev) {
            if (dev == null) return null;
            String mfg = dev.getManufacturer() != null ? dev.getManufacturer().trim() : "";
            String model = dev.getModel() != null ? dev.getModel().trim() : "";
            String combined = (mfg + " " + model).trim();
            return combined.isEmpty() ? null : combined;
        }

        private static String mapSleepStageType(int type) {
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE) return "awake";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED) return "awake_in_bed";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED) return "out_of_bed";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT) return "light";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP) return "deep";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) return "rem";
            if (type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING) return "sleeping";
            return "unknown";
        }

        private static boolean isAwakeStage(int type) {
            return type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE
                || type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED
                || type == android.health.connect.datatypes.SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED;
        }
    }
}

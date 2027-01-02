import { DataNormalizer } from './utils/DataNormalizer';
import type { HealthMetric, HealthMetricType, WearableBrand } from './WearableTypes';

export type HealthSourceCategory =
  | 'first_party_brand'
  | 'third_party_sync_provider'
  | 'unknown';

export interface HealthSourceClassification {
  packageName: string;
  displayName: string;
  brand: WearableBrand;
  category: HealthSourceCategory;
  /**
   * True only when the package is an official first-party companion app.
   * Intermediary sync apps (e.g., Health Sync, Strava, Google Fit) do NOT
   * prove the underlying hardware brand unless device metadata confirms it.
   */
  claimsUnderlyingHardware: boolean;
  requiresAndroid14?: boolean;
}

/**
 * Verified official Android package identifiers only (never fabricated).
 */
const VERIFIED_HEALTH_SOURCES: Record<string, Omit<HealthSourceClassification, 'packageName'>> = {
  'com.garmin.android.apps.connectmobile': {
    displayName: 'Garmin Connect',
    brand: 'garmin',
    category: 'first_party_brand',
    claimsUnderlyingHardware: true,
    requiresAndroid14: true,
  },
  'com.sec.android.app.shealth': {
    displayName: 'Samsung Health',
    brand: 'samsung',
    category: 'first_party_brand',
    claimsUnderlyingHardware: true,
  },
  'com.huawei.health': {
    displayName: 'Huawei Health',
    brand: 'huawei',
    category: 'first_party_brand',
    claimsUnderlyingHardware: true,
  },
  'com.huami.watch.hmwatchmanager': {
    displayName: 'Zepp (Amazfit)',
    brand: 'amazfit',
    category: 'first_party_brand',
    claimsUnderlyingHardware: true,
  },
  'com.coros.coros': {
    displayName: 'COROS',
    brand: 'coros',
    category: 'first_party_brand',
    claimsUnderlyingHardware: true,
  },
  'nl.appyhapps.healthsync': {
    displayName: 'Health Sync (Third-Party Bridge)',
    brand: 'generic',
    category: 'third_party_sync_provider',
    claimsUnderlyingHardware: false,
  },
  'com.google.android.apps.fitness': {
    displayName: 'Google Fit (Third-Party Aggregator)',
    brand: 'generic',
    category: 'third_party_sync_provider',
    claimsUnderlyingHardware: false,
  },
  'com.strava': {
    displayName: 'Strava (Third-Party Platform)',
    brand: 'generic',
    category: 'third_party_sync_provider',
    claimsUnderlyingHardware: false,
  },
};

/**
 * Classifies actual Health Connect DataOrigin package identifiers and manages
 * per-user primary data source preferences when multiple apps record the same metric.
 */
export class HealthConnectSourceRegistry {
  // Key: `${userId}:${metricType}` -> packageName
  private readonly primarySourceByUserMetric = new Map<string, string>();

  static classify(packageName: unknown): HealthSourceClassification {
    if (!DataNormalizer.isValidSourceApplication(packageName)) {
      return {
        packageName: '',
        displayName: 'Invalid / Unknown Source',
        brand: 'generic',
        category: 'unknown',
        claimsUnderlyingHardware: false,
      };
    }

    const normalized = packageName.trim().toLowerCase();
    const known = VERIFIED_HEALTH_SOURCES[normalized];
    if (known) {
      return {
        packageName: normalized,
        ...known,
      };
    }

    return {
      packageName: normalized,
      displayName: `Unknown Source (${normalized})`,
      brand: 'generic',
      category: 'unknown',
      claimsUnderlyingHardware: false,
    };
  }

  static classifyAll(packages: readonly string[]): HealthSourceClassification[] {
    const seen = new Set<string>();
    const results: HealthSourceClassification[] = [];
    for (const pkg of packages) {
      if (!DataNormalizer.isValidSourceApplication(pkg)) continue;
      const norm = pkg.trim().toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      results.push(HealthConnectSourceRegistry.classify(norm));
    }
    return results;
  }

  setPrimarySource(userId: string, metricType: HealthMetricType, packageName: string | null): void {
    const key = `${userId}:${metricType}`;
    if (!packageName || !DataNormalizer.isValidSourceApplication(packageName)) {
      this.primarySourceByUserMetric.delete(key);
      return;
    }
    this.primarySourceByUserMetric.set(key, packageName.trim().toLowerCase());
  }

  getPrimarySource(userId: string, metricType: HealthMetricType): string | null {
    return this.primarySourceByUserMetric.get(`${userId}:${metricType}`) ?? null;
  }

  getAllPrimarySourcesForUser(userId: string): Partial<Record<HealthMetricType, string>> {
    const out: Partial<Record<HealthMetricType, string>> = {};
    const prefix = `${userId}:`;
    for (const [key, pkg] of this.primarySourceByUserMetric.entries()) {
      if (key.startsWith(prefix)) {
        const metricType = key.slice(prefix.length) as HealthMetricType;
        out[metricType] = pkg;
      }
    }
    return out;
  }

  clearUserPreferences(userId: string): void {
    const prefix = `${userId}:`;
    for (const key of Array.from(this.primarySourceByUserMetric.keys())) {
      if (key.startsWith(prefix)) {
        this.primarySourceByUserMetric.delete(key);
      }
    }
  }

  /**
   * Filters a list of metrics so that whenever a user has chosen a primary source
   * for a given metricType (and records from that source exist), competing duplicate
   * sources are excluded from aggregation.
   */
  filterMetricsByPrimarySource(userId: string, metrics: readonly HealthMetric[]): HealthMetric[] {
    const grouped = new Map<HealthMetricType, HealthMetric[]>();
    for (const m of metrics) {
      const list = grouped.get(m.metricType) ?? [];
      list.push(m);
      grouped.set(m.metricType, list);
    }

    const result: HealthMetric[] = [];
    for (const [metricType, items] of grouped.entries()) {
      const preferred = this.getPrimarySource(userId, metricType);
      if (preferred) {
        const matched = items.filter((m) => m.sourceApplication.toLowerCase() === preferred);
        result.push(...(matched.length > 0 ? matched : items));
      } else {
        result.push(...items);
      }
    }
    return result;
  }
}

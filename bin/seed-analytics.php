<?php
/**
 * Seeds realistic ChatHelp analytics data for performance testing.
 *
 * Development only: `/bin` is excluded from release builds by .distignore.
 *
 *   wp eval-file wp-content/plugins/chat-help/bin/seed-analytics.php events=250000 months=12 reset
 *
 * Options:
 *   events=<n>   Minimum number of raw events to create (default 250000).
 *   months=<n>   How far back the data reaches (default 12).
 *   leads=<n>    Leads to create (default 3000).
 *   widgets=<n>  floating_widget posts to create if fewer exist (default 5).
 *   seed=<n>     RNG seed, so two runs produce the same data (default 42).
 *   reset        Empty the raw, summary and leads tables first.
 *
 * The output mirrors what the 3.7.1 tracker sends: one `visitor` per session
 * (widget 0), `view` per page with a bubble (carrying the widget id), and
 * `conversion` with widget 0. Rows are in chronological order, so `id` rises
 * with `created_at` as in a real table.
 *
 * @package chat-help
 */

if (! defined('WP_CLI') || ! WP_CLI) {
    exit;
}

$chat_help_seed_opts = [];
foreach ((array) ($args ?? []) as $chat_help_seed_arg) {
    if (preg_match('/^([a-z]+)(?:=(.*))?$/', $chat_help_seed_arg, $chat_help_seed_m)) {
        $chat_help_seed_opts[$chat_help_seed_m[1]] = $chat_help_seed_m[2] ?? true;
    }
}

( static function (array $opts) {
    global $wpdb;

    $target      = (int) ($opts['events'] ?? 250000);
    $months      = (int) ($opts['months'] ?? 12);
    $lead_target = (int) ($opts['leads'] ?? 3000);
    $widget_goal = (int) ($opts['widgets'] ?? 5);
    mt_srand((int) ($opts['seed'] ?? 42));

    $raw   = $wpdb->prefix . 'chat_help_analytics';
    $leads = $wpdb->prefix . 'chat_help_leads';

    if (! empty($opts['reset'])) {
        foreach (['chat_help_analytics', 'chat_help_analytics_daily', 'chat_help_analytics_daily_dim', 'chat_help_leads'] as $name) {
            $table = $wpdb->prefix . $name;
            if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $table))) {
                $wpdb->query("TRUNCATE TABLE `$table`");
            }
        }
        delete_option('chat_help_analytics_state');
    }

    // Floating widgets, so the "All / Global / <widget>" filter has real choices.
    $widget_ids = get_posts([
        'post_type'      => 'floating_widget',
        'post_status'    => 'publish',
        'posts_per_page' => -1,
        'fields'         => 'ids',
    ]);
    if (! post_type_exists('floating_widget')) {
        register_post_type('floating_widget', ['public' => false]);
    }
    for ($i = count($widget_ids); $i < $widget_goal; $i++) {
        $widget_ids[] = wp_insert_post([
            'post_type'   => 'floating_widget',
            'post_status' => 'publish',
            'post_title'  => 'Seed Widget ' . ($i + 1),
        ]);
    }
    // Share of views per widget: 0 is the Global Chat, the busiest by far.
    $widget_pool = array_merge(array_fill(0, 8, 0), $widget_ids);

    // Long-tail page list: a few hot pages and many rarely visited ones.
    $pages = ['/', '/pricing/', '/contact/', '/shop/', '/about/', '/blog/'];
    for ($i = 1; $i <= 300; $i++) {
        $pages[] = ($i % 3 ? '/blog/post-' : '/product/item-') . $i . '/';
    }

    $pick_page = static function () use ($pages) {
        $count = count($pages);
        $rank  = (int) floor($count ** (mt_rand() / mt_getrandmax())) - 1;
        return $pages[min(max($rank, 0), $count - 1)];
    };

    $weighted = static function (array $weights) {
        $roll = mt_rand(1, (int) array_sum($weights));
        foreach ($weights as $value => $weight) {
            $roll -= $weight;
            if ($roll <= 0) {
                return (string) $value;
            }
        }
        return (string) array_key_first($weights);
    };

    $countries = ['US' => 28, 'GB' => 10, 'IN' => 14, 'BD' => 9, 'DE' => 7, 'BR' => 8, 'ID' => 6, 'NG' => 4, 'CA' => 4, 'AU' => 3, 'FR' => 3, 'ES' => 2, 'XX' => 2];
    $browsers  = ['Chrome' => 62, 'Safari' => 21, 'Edge' => 6, 'Firefox' => 5, 'Samsung' => 4, 'Opera' => 1, 'Other' => 1];
    $devices   = ['mobile' => 62, 'desktop' => 35, 'other' => 3];

    // Day weights: traffic grows through the year and dips at weekends.
    $now    = current_time('timestamp');
    $start  = strtotime("-$months months", $now);
    $days   = (int) ceil(($now - $start) / DAY_IN_SECONDS);
    $weight = [];
    for ($d = 0; $d < $days; $d++) {
        $dow        = (int) gmdate('N', $start + $d * DAY_IN_SECONDS);
        $weight[$d] = (0.5 + $d / $days) * ($dow >= 6 ? 0.6 : 1.0);
    }
    $weight_sum = array_sum($weight);

    // Business-hours curve.
    $hour_weight = [];
    for ($h = 0; $h < 24; $h++) {
        $hour_weight[$h] = 1 + (int) (6 * max(0, sin(($h - 6) / 15 * M_PI)));
    }

    $buffer  = [];
    $total   = 0;
    $flush   = static function () use (&$buffer, &$total, $wpdb, $raw) {
        if (! $buffer) {
            return;
        }
        $wpdb->query("INSERT INTO `$raw` (widget_id,event_type,device_type,country,browser,page_url,session_id,created_at) VALUES " . implode(',', $buffer));
        $total += count($buffer);
        $buffer = [];
    };

    // Roughly 3.6 events per session on average.
    $sessions_needed = (int) ceil($target / 3.6);
    $progress_mark   = 0;

    for ($d = 0; $d < $days; $d++) {
        $day_sessions = (int) round($sessions_needed * $weight[$d] / $weight_sum);
        $day_times    = [];
        for ($s = 0; $s < $day_sessions; $s++) {
            $hour        = (int) $weighted($hour_weight);
            $day_times[] = $start + $d * DAY_IN_SECONDS + $hour * 3600 + mt_rand(0, 3599);
        }
        sort($day_times);

        foreach ($day_times as $ts) {
            $sid     = substr(md5((string) mt_rand() . $ts), 0, 20);
            $device  = $weighted($devices);
            $country = $weighted($countries);
            $browser = $weighted($browsers);
            $row     = static function ($event, $widget, $page, $when) use ($device, $country, $browser, $sid, $wpdb) {
                return $wpdb->prepare(
                    '(%d,%s,%s,%s,%s,%s,%s,%s)',
                    $widget,
                    $event,
                    $device,
                    $country,
                    $browser,
                    $page,
                    $sid,
                    gmdate('Y-m-d H:i:s', $when)
                );
            };

            $page     = $pick_page();
            $buffer[] = $row('visitor', 0, $page, $ts);
            $widget   = $widget_pool[array_rand($widget_pool)];

            $page_views = 1 + (mt_rand(1, 100) > 55 ? mt_rand(1, 4) : 0);
            for ($pv = 0; $pv < $page_views; $pv++) {
                $when     = $ts + $pv * mt_rand(15, 120);
                $buffer[] = $row('view', $widget, $page, $when);
                if (mt_rand(1, 100) <= 9) {
                    $buffer[] = $row('conversion', 0, $page, $when + mt_rand(3, 60));
                }
                $page = $pick_page();
            }

            if (count($buffer) >= 1000) {
                $flush();
                if ($total - $progress_mark >= 50000) {
                    $progress_mark = $total;
                    WP_CLI::log(sprintf('  %s events...', number_format($total)));
                }
            }
        }
    }
    $flush();

    // Top up if rounding left the run short of the requested minimum.
    while ($total < $target) {
        $ts       = $now - mt_rand(0, $days * DAY_IN_SECONDS);
        $buffer[] = $wpdb->prepare(
            '(%d,%s,%s,%s,%s,%s,%s,%s)',
            0,
            'view',
            $weighted($devices),
            $weighted($countries),
            $weighted($browsers),
            $pick_page(),
            substr(md5((string) mt_rand()), 0, 20),
            gmdate('Y-m-d H:i:s', $ts)
        );
        if (count($buffer) >= 1000) {
            $flush();
        }
    }
    $flush();

    // Leads: the table has only id/field/meta/agent_name/created_at.
    $lead_rows = 0;
    for ($i = 0; $i < $lead_target; $i++) {
        $ts     = $start + mt_rand(0, $days * DAY_IN_SECONDS);
        $values = $wpdb->prepare(
            '(%s,%s,%s,%s)',
            serialize(['name' => "Lead $i", 'message' => 'Seed enquiry']), // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- Same format the plugin stores.
            serialize(['page' => $pick_page(), 'browser' => $weighted($browsers)]), // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- Same format the plugin stores.
            'Agent ' . (($i % 4) + 1),
            gmdate('Y-m-d H:i:s', $ts)
        );
        $wpdb->query("INSERT INTO `$leads` (field,meta,agent_name,created_at) VALUES $values");
        $lead_rows++;
    }

    WP_CLI::success(sprintf(
        '%s events, %s leads, %d widgets, %d days ending %s.',
        number_format($total),
        number_format($lead_rows),
        count($widget_ids),
        $days,
        gmdate('Y-m-d', $now)
    ));
} )($chat_help_seed_opts);

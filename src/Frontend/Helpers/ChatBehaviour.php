<?php

/**
 * What a chat does outside its hours, and when it opens by itself.
 *
 * Agent hours are checked in the visitor's browser (pages are cached), so this
 * class only turns the saved settings into the small configuration the script
 * reads: an attribute on the chat's wrapper, and the auto-open settings.
 *
 * @link       https://themeatelier.net
 * @since      3.10.0
 *
 * @package    chat-help
 * @subpackage chat-help/src/Frontend/Helpers
 */

namespace ThemeAtelier\ChatHelp\Frontend\Helpers;

// don't call the file directly.
if (! defined('ABSPATH')) {
	exit;
}

class ChatBehaviour
{
	/**
	 * Option that remembers that chats saved before 3.10.0 were looked at.
	 */
	const CHECKED_OPTION = 'chat_help_offline_checked';

	/**
	 * Option set when at least one chat was kept on the old behaviour, so the
	 * admin can be told about the new choice.
	 */
	const NOTICE_OPTION = 'chat_help_offline_notice';

	/**
	 * What happens outside the hours.
	 *
	 * A chat without the setting was saved before 3.10.0: its send button is
	 * blocked, as it always was.
	 *
	 * @param array $options Chat settings.
	 * @return string message|hide|block
	 */
	public static function offline_action($options)
	{
		$action = isset($options['offline_action']) ? (string) $options['offline_action'] : '';
		// "other" is a Pro choice; without Pro those chats keep taking messages.
		if ('other' === $action) {
			return 'message';
		}
		return in_array($action, array('message', 'hide', 'block'), true) ? $action : 'block';
	}

	/**
	 * The offline settings as an HTML attribute for the chat's wrapper.
	 *
	 * @param array $options Chat settings.
	 * @return string Escaped attribute, with a leading space.
	 */
	public static function offline_attr($options)
	{
		$options = is_array($options) ? $options : array();
		$config  = array('action' => self::offline_action($options));

		if (! empty($options['offline_action']) && ! empty($options['offline_back_time'])) {
			$config['back'] = array(
				/* translators: %s: time, such as 9:00 AM. */
				'today'    => __('Back at %s', 'chat-help'),
				/* translators: %s: time, such as 9:00 AM. */
				'tomorrow' => __('Back tomorrow at %s', 'chat-help'),
				/* translators: 1: weekday or date, such as Monday or 4 January. 2: time, such as 9:00 AM. */
				'day'      => __('Back on %1$s at %2$s', 'chat-help'),
			);
			// Follow the site's own time format: "g:i a" is a 12-hour clock.
			$config['hour12'] = (bool) preg_match('/(?<!\\\\)[gh]/', (string) get_option('time_format'));
		}

		return ' data-wh-offline="' . esc_attr(wp_json_encode($config)) . '"';
	}

	/**
	 * When the chat opens by itself, for the script.
	 *
	 * @param array $options Chat settings.
	 * @return array
	 */
	public static function auto_open_config($options)
	{
		$options = is_array($options) ? $options : array();
		$trigger = isset($options['auto_open_trigger']) ? (string) $options['auto_open_trigger'] : 'delay';

		return array(
			'trigger' => 'scroll' === $trigger ? 'scroll' : 'delay',
			'scroll'  => max(1, min(100, isset($options['auto_open_scroll']) ? (int) $options['auto_open_scroll'] : 50)),
			// Stays closed for a day once the visitor closes it.
			'repeat'  => 'closed',
		);
	}

	/**
	 * Whether a chat, or one of its agents, has hours other than "always".
	 *
	 * @param array $options Chat settings.
	 * @return bool
	 */
	public static function uses_hours($options)
	{
		if (! is_array($options)) {
			return false;
		}
		$schedules = array(isset($options['opt-availablity']) ? $options['opt-availablity'] : array());
		$agents    = isset($options['opt-chat-agents']) && is_array($options['opt-chat-agents']) ? $options['opt-chat-agents'] : array();
		foreach ($agents as $agent) {
			$schedules[] = isset($agent['opt-availablity']) ? $agent['opt-availablity'] : array();
		}
		foreach ($schedules as $schedule) {
			foreach ((array) $schedule as $day) {
				$from = ! empty($day['from']) ? $day['from'] : '00:00';
				$to   = ! empty($day['to']) ? $day['to'] : '23:59';
				if ('00:00' !== $from || '23:59' !== $to) {
					return true;
				}
			}
		}
		return false;
	}

	/**
	 * Keep chats saved before 3.10.0 working the way they did.
	 *
	 * New chats keep taking messages outside their hours. Chats that already
	 * use hours blocked the send button, and changing that is the site owner's
	 * choice, so the old behaviour is written into their settings.
	 *
	 * @param bool $force Look again, e.g. after importing older settings.
	 * @return void
	 */
	public static function keep_saved_chats($force = false)
	{
		if (! $force && get_option(self::CHECKED_OPTION)) {
			return;
		}

		$kept    = false;
		$options = get_option('cwp_option');
		if (is_array($options) && ! isset($options['offline_action']) && self::uses_hours($options)) {
			update_option('cwp_option', self::with_old_behaviour($options));
			$kept = true;
		}

		$chats = get_posts(
			array(
				'post_type'        => 'floating_widget',
				'post_status'      => 'any',
				'numberposts'      => -1,
				'fields'           => 'ids',
				'suppress_filters' => true,
			)
		);
		foreach ($chats as $chat_id) {
			$meta = get_post_meta($chat_id, 'ch_meta', true);
			if (is_array($meta) && ! isset($meta['offline_action']) && self::uses_hours($meta)) {
				update_post_meta($chat_id, 'ch_meta', wp_slash(self::with_old_behaviour($meta)));
				$kept = true;
			}
		}

		if ($kept) {
			update_option(self::NOTICE_OPTION, '1', false);
		}
		update_option(self::CHECKED_OPTION, '1');
	}

	/**
	 * @param array $options Chat settings.
	 * @return array
	 */
	private static function with_old_behaviour($options)
	{
		$options['offline_action']    = 'block';
		$options['offline_back_time'] = false;
		return $options;
	}
}

<?php

/**
 * Translation of the texts typed into the plugin settings.
 *
 * Everything a visitor reads in a chat (agent name, welcome message, button
 * labels, form labels, WooCommerce button labels…) is typed into the settings
 * and stored in the database, so translation files (.po/.mo, Loco Translate)
 * never reach it. This class hands those texts to the multilingual plugin's
 * string translation instead:
 *
 * - Polylang: Languages › Translations (group "Chat Help").
 * - WPML: WPML › String Translation (domain "Chat Help").
 *
 * Strings are registered in the admin and translated on the front end only:
 * the settings screens, REST, cron and WP-CLI always see the saved values, so a
 * translation can never be saved back over the original.
 *
 * @link       https://themeatelier.net
 * @package    chat-help
 * @subpackage chat-help/src/Includes
 */

namespace ThemeAtelier\ChatHelp\Includes;

// don't call the file directly.
if (! defined('ABSPATH')) {
	exit;
}

class Multilingual
{
	/**
	 * Group (Polylang) / domain (WPML) the strings are listed under.
	 */
	const CONTEXT = 'Chat Help';

	/**
	 * Option key that remembers what was last registered with WPML, so WPML is
	 * only written to when a text changes.
	 */
	const WPML_HASH_OPTION = 'chat_help_wpml_strings';

	/**
	 * Visitor-facing text fields of the chat (`cwp_option`). Keys inside repeaters (agents, form fields, select
	 * options) are matched at any depth. Field key => multiline.
	 */
	const CHAT_KEYS = array(
		'agent-name'                         => false,
		'agent-designation'                  => false,
		'agent-subtitle'                     => false,
		'offline_agent_subtitle'             => false,
		'offline_other_text'                 => false,
		'agent-online-text'                  => false,
		'agent-offline-text'                 => false,
		'agent-message'                      => true,
		'agent_with_input_message'           => true,
		'agent_input_placeholder'            => false,
		'agent_with_input_prefilled_message' => true,
		'prefilled_message'                  => true,
		'whatsapp_message_template'          => true,
		'submit_button_text'                 => false,
		'label'                              => false,
		'placeholder'                        => false,
		'select_default_option'              => false,
		'option'                             => false,
		'custom_validation_message'          => false,
		'bubble-title'                       => false,
		'bubble-subtitle'                    => false,
		'gdpr-compliance-content'            => true,
		'chat-button-text'                   => false,
		'footer_content_text'                => true,
		'button_top_label'                   => false,
		'bubble-text'                        => false,
		'chat_button_top_label'              => false,
		'chat_button_text'                   => false,
		'online_text'                        => false,
		'offline_text'                       => false,
		'bubble_button_tooltip_text'         => false,
	);

	/**
	 * Visitor-facing text fields of the WooCommerce buttons (`ch_wooCommerce`).
	 */
	const WOO_KEYS = array(
		'shop_page_button_message'           => true,
		'shop_page_button_top_label'         => false,
		'shop_page_button_text'              => false,
		'product_page_button_message'        => true,
		'product_page_button_top_label'      => false,
		'product_page_button_text'           => false,
		'cart_page_button_message'           => true,
		'cart_page_button_top_label'         => false,
		'cart_page_button_text'              => false,
		'checkout_page_button_message'       => true,
		'checkout_page_button_top_label'     => false,
		'checkout_page_button_text'          => false,
		'thank_you_page_button_message'      => true,
		'thank_you_page_custom_title'        => false,
		'thank_you_page_custom_subtitle'     => false,
		'thank_you_page_order_summery_label' => false,
		'thank_you_page_payment_link_label'  => false,
		'thank_you_page_view_order_label'    => false,
		'thank_you_page_order_number_label'  => false,
		'thank_you_page_shipping_label'      => false,
		'thank_you_page_button_top_label'    => false,
		'thank_you_page_button_text'         => false,
	);

	/**
	 * Visitor-facing text fields of the general settings (`ch_settings`).
	 */
	const SETTINGS_KEYS = array(
		'desktop_qr_code_text' => false,
	);

	/**
	 * Hook everything up. Safe to call when no multilingual plugin is active:
	 * the hooks then do nothing.
	 *
	 * @return void
	 */
	public static function init()
	{
		add_action('admin_init', array(__CLASS__, 'register_strings'));

		foreach (self::option_groups() as $option => $group) {
			add_filter('option_' . $option, static function ($value) use ($option, $group) {
				return Multilingual::translate($value, $group['keys'], $group['label']);
			});
		}
	}

	/**
	 * The options whose texts are translated, with their field list and the
	 * name they are listed under.
	 *
	 * @return array
	 */
	private static function option_groups()
	{
		return array(
			'cwp_option'     => array('keys' => self::CHAT_KEYS, 'label' => 'Global Chat'),
			'ch_wooCommerce' => array('keys' => self::WOO_KEYS, 'label' => 'WooCommerce'),
			'ch_settings'    => array('keys' => self::SETTINGS_KEYS, 'label' => 'Settings'),
		);
	}

	/**
	 * Which multilingual plugin handles the strings: 'polylang', 'wpml' or ''.
	 *
	 * @return string
	 */
	private static function engine()
	{
		if (function_exists('pll__') && function_exists('pll_register_string')) {
			return 'polylang';
		}
		if (defined('ICL_SITEPRESS_VERSION')) {
			return 'wpml';
		}
		return '';
	}

	/**
	 * Translate on front-end requests only (pages and front-end AJAX such as
	 * the chat form). Never on the settings screens, REST, cron or WP-CLI.
	 *
	 * @return bool
	 */
	private static function should_translate()
	{
		if ('' === self::engine()) {
			return false;
		}
		if ((defined('REST_REQUEST') && REST_REQUEST) || (defined('WP_CLI') && WP_CLI) || wp_doing_cron()) {
			return false;
		}
		if (is_admin() && ! wp_doing_ajax()) {
			return false;
		}
		return true;
	}

	/**
	 * Translate the text fields of a settings array for the visitor's language.
	 *
	 * A form field's original label is kept in `label_source`: it names the
	 * form's message variables ({name}, {email}…), which must not change with
	 * the language.
	 *
	 * @param mixed  $value  Settings array.
	 * @param array  $keys   Field key => multiline.
	 * @param string $label  Name the strings are listed under.
	 * @return mixed
	 */
	public static function translate($value, $keys, $label)
	{
		if (! is_array($value) || ! self::should_translate()) {
			return $value;
		}
		return self::walk($value, $keys, $label, array(), 'translate');
	}

	/**
	 * Register every text of the saved settings with the multilingual plugin.
	 * Polylang keeps registrations in memory, so they are made on each admin
	 * load; WPML stores them, so it is only written to when a text changed.
	 *
	 * @return void
	 */
	public static function register_strings()
	{
		$engine = self::engine();
		if ('' === $engine || wp_doing_ajax()) {
			return;
		}

		$strings = array();
		foreach (self::option_groups() as $option => $group) {
			$value = get_option($option);
			if (is_array($value)) {
				$strings = array_merge($strings, self::collect($value, $group['keys'], $group['label']));
			}
		}

		if ('polylang' === $engine) {
			foreach ($strings as $string) {
				pll_register_string($string['name'], $string['value'], self::CONTEXT, $string['multiline']);
			}
			return;
		}

		$hash = md5(wp_json_encode($strings));
		if (get_option(self::WPML_HASH_OPTION) === $hash) {
			return;
		}
		foreach ($strings as $string) {
			do_action('wpml_register_single_string', self::CONTEXT, $string['name'], $string['value']);
		}
		update_option(self::WPML_HASH_OPTION, $hash, false);
	}

	/**
	 * Every translatable text of a settings array.
	 *
	 * @param array  $value Settings array.
	 * @param array  $keys  Field key => multiline.
	 * @param string $label Name the strings are listed under.
	 * @return array[] { name, value, multiline }
	 */
	private static function collect($value, $keys, $label)
	{
		$strings = array();
		self::walk($value, $keys, $label, array(), 'collect', $strings);
		return $strings;
	}

	/**
	 * Walk a settings array and collect or translate its text fields.
	 *
	 * @param array  $value   Settings array (or a part of it).
	 * @param array  $keys    Field key => multiline.
	 * @param string $label   Name the strings are listed under.
	 * @param array  $path    Keys leading to $value.
	 * @param string $mode    'collect' or 'translate'.
	 * @param array  $strings Collected strings (collect mode).
	 * @return array
	 */
	private static function walk($value, $keys, $label, $path, $mode, &$strings = array())
	{
		if ('translate' === $mode && isset($value['label'], $value['field_select']) && is_string($value['label']) && ! isset($value['label_source'])) {
			$value['label_source'] = $value['label'];
		}

		foreach ($value as $key => $item) {
			$item_path = array_merge($path, array((string) $key));
			if (is_array($item)) {
				$value[$key] = self::walk($item, $keys, $label, $item_path, $mode, $strings);
				continue;
			}
			if (! is_string($item) || '' === trim($item) || ! is_string($key) || ! isset($keys[$key])) {
				continue;
			}
			$name = $label . ': ' . implode(' / ', $item_path);
			if ('collect' === $mode) {
				$strings[] = array('name' => $name, 'value' => $item, 'multiline' => (bool) $keys[$key]);
			} else {
				$value[$key] = self::translate_string($item, $name);
			}
		}
		return $value;
	}

	/**
	 * Translation of one string for the current language, or the string itself.
	 *
	 * @param string $string Saved text.
	 * @param string $name   Name it was registered under.
	 * @return string
	 */
	private static function translate_string($string, $name)
	{
		if ('polylang' === self::engine()) {
			return pll__($string);
		}
		return apply_filters('wpml_translate_single_string', $string, self::CONTEXT, $name);
	}
}

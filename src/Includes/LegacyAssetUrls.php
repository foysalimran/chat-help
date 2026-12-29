<?php

/**
 * Old image URLs in saved settings.
 *
 * Older versions kept the bundled images (default agent photos, the user
 * avatar) in src/assets/image/. They now live in src/Frontend/assets/image/,
 * but settings saved back then still hold the old URLs, so those photos show
 * as broken images. This rewrites such URLs when the settings are read, for
 * files that exist in the new folder. Nothing is changed in the database
 * until the settings are saved again, which then stores the working URL.
 *
 * @link       https://themeatelier.net
 * @since      3.9.0
 *
 * @package    chat-help
 * @subpackage chat-help/src/Includes
 * @author     ThemeAtelier<themeatelierbd@gmail.com>
 */

namespace ThemeAtelier\ChatHelp\Includes;

if (!defined('ABSPATH')) {
	exit;
}

class LegacyAssetUrls
{
	/** Settings stored as options that can hold image URLs. */
	const OPTIONS = array('cwp_option', 'ch_wooCommerce', 'ch_settings');

	/**
	 * Hook the option reads.
	 *
	 * @return void
	 */
	public static function register()
	{
		foreach (self::OPTIONS as $option) {
			add_filter('option_' . $option, array(__CLASS__, 'fix'));
		}
	}

	/**
	 * Rewrite old bundled-image URLs anywhere inside a settings value.
	 *
	 * @param mixed $value Option or meta value.
	 * @return mixed
	 */
	public static function fix($value)
	{
		if (is_array($value)) {
			foreach ($value as $key => $item) {
				$value[$key] = self::fix($item);
			}
			return $value;
		}
		if (!is_string($value) || false === strpos($value, '/src/assets/image/')) {
			return $value;
		}
		return preg_replace_callback(
			'#/plugins/(chat-help(?:-pro)?)/src/assets/image/([A-Za-z0-9._-]+)#',
			static function ($match) {
				// Only point at a file that plugin (free or Pro) really ships.
				if (!file_exists(trailingslashit(dirname(dirname(dirname(__DIR__)))) . $match[1] . '/src/Frontend/assets/image/' . $match[2])) {
					return $match[0];
				}
				return '/plugins/' . $match[1] . '/src/Frontend/assets/image/' . $match[2];
			},
			$value
		);
	}
}

<?php

/**
 * One-time notice for sites whose chats use agent hours: since 3.10.0 a chat
 * can keep taking messages outside those hours.
 *
 * @link       https://themeatelier.net
 * @since      3.10.0
 *
 * @package    chat-help
 * @subpackage chat-help/src/Admin
 */

namespace ThemeAtelier\ChatHelp\Admin;

use ThemeAtelier\ChatHelp\Frontend\Helpers\ChatBehaviour;

// don't call the file directly.
if (! defined('ABSPATH')) {
	exit;
}

class OfflineNotice
{
	const ACTION = 'chat_help_dismiss_offline_notice';

	public static function init()
	{
		add_action('admin_init', array(ChatBehaviour::class, 'keep_saved_chats'), 5, 0);
		add_action('admin_notices', array(__CLASS__, 'show'));
		add_action('admin_post_' . self::ACTION, array(__CLASS__, 'dismiss'));
	}

	public static function show()
	{
		if (! get_option(ChatBehaviour::NOTICE_OPTION) || ! current_user_can('manage_options')) {
			return;
		}
		$screen = function_exists('get_current_screen') ? get_current_screen() : null;
		if (! $screen || ! in_array($screen->id, array('dashboard', 'plugins'), true)) {
			return;
		}
		$settings = admin_url('admin.php?page=chat-help#/global?section=general');
		$dismiss  = wp_nonce_url(admin_url('admin-post.php?action=' . self::ACTION), self::ACTION);
		?>
		<div class="notice notice-info">
			<p>
				<strong><?php esc_html_e('ChatHelp:', 'chat-help'); ?></strong>
				<?php esc_html_e('Outside your agent hours, visitors can’t send you a message. You can now keep taking messages while you’re offline. Nothing changes until you choose it.', 'chat-help'); ?>
			</p>
			<p>
				<a class="button button-primary" href="<?php echo esc_url($settings); ?>"><?php esc_html_e('Open the chat settings', 'chat-help'); ?></a>
				<a class="button" href="<?php echo esc_url($dismiss); ?>"><?php esc_html_e('Dismiss', 'chat-help'); ?></a>
			</p>
		</div>
		<?php
	}

	public static function dismiss()
	{
		check_admin_referer(self::ACTION);
		if (! current_user_can('manage_options')) {
			wp_die(esc_html__('You are not allowed to do this.', 'chat-help'), '', array('response' => 403));
		}
		delete_option(ChatBehaviour::NOTICE_OPTION);
		wp_safe_redirect(wp_get_referer() ? wp_get_referer() : admin_url());
		exit;
	}
}

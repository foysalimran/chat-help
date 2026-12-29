<?php

/**
 * Views class for Shortcode generator options.
 *
 * @link       https://themeatelier.net
 * @since      1.0.0
 *
 * @package chat-help
 * @subpackage chat-help/src/Admin/Views/Analytics
 * @author     ThemeAtelier<themeatelierbd@gmail.com>
 */

namespace ThemeAtelier\ChatHelp\Admin\Views;

use ThemeAtelier\ChatHelp\Admin\Schema\SchemaRegistry;

class Analytics
{
    /**
     * Create Option fields for the setting options.
     *
     * @param string $prefix Option setting key prefix.
     * @return void
     */
    public static function options($prefix)
    {
        SchemaRegistry::createSection(
            $prefix,
            array(
                'title' => esc_html__('Analytics', 'chat-help'),
                'icon'  => 'icofont-chart-bar-graph',
                'fields' => array(
                    array(
                        'id'      => 'analytics_track_editors',
                        'type'    => 'switcher',
                        'title'   => esc_html__('Track Logged-in Editors', 'chat-help'),
                        'default' => false,
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Include your own team in the dashboard numbers. When off, visitors who can edit posts are not tracked.', 'chat-help') . '</div>',
                    ),
                    array(
                        'id'      => 'analytics_retention_days',
                        'type'    => 'number',
                        'title'   => esc_html__('Keep Raw Events (days)', 'chat-help'),
                        'default' => 90,
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Older raw events are deleted once they are counted in the daily summaries, so reports keep their full history. Use 0 to keep raw events forever.', 'chat-help') . '</div>',
                    ),
                    array(
                        'id'      => 'google_analytics',
                        'type'    => 'switcher',
                        'title'   => esc_html__('Google Analytics', 'chat-help'),
                        'default' => true,
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Enable tracking of WhatsApp button clicks and interactions in Google Analytics.', 'chat-help') . '</div>',
                    ),
                    array(
                        'id'      => 'event_name',
                        'type'    => 'text',
                        'title'   => esc_html__('Event Name', 'chat-help'),
                        'default' => 'chat_help_click',
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Set a custom event name for tracking in Google Analytics. Use letters, numbers and underscores: other characters are sent as underscores, as Google Analytics 4 requires.', 'chat-help') . '</div>',
                        'dependency' =>  array('google_analytics',   '==', 'true'),
                    ),
                    array(
                        'id'      => 'analytics_destination',
                        'type'    => 'button_set',
                        'title'   => esc_html__('Send Events To', 'chat-help'),
                        'options' => array(
                            'gtag'      => esc_html__('Google tag (gtag.js)', 'chat-help'),
                            'datalayer' => esc_html__('Google Tag Manager', 'chat-help'),
                            'both'      => esc_html__('Both', 'chat-help'),
                        ),
                        'default' => 'gtag',
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Google tag sends the event with gtag(). Google Tag Manager pushes it to the dataLayer, where a Custom Event trigger can pick it up. Choose Both only if Google Tag Manager does not also forward these events to the same Google Analytics property, or clicks are counted twice.', 'chat-help') . '</div>',
                        'dependency' =>  array('google_analytics',   '==', 'true'),
                    ),
                    array(
                        'id'      => 'google_analytics_parameter',
                        'type'    => 'repeater',
                        'class'   => 'google_analytics_repeater',
                        'clone'   => false,
                        'title'   => esc_html__('Google Analytics Parameter(s)', 'chat-help'),
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Define additional parameters to send with your Google Analytics events. Supports variables, URL parameters, and cookies.', 'chat-help') . '</div>',
                        'desc' => wp_kses_post('<div style="margin-bottom: 10px;"><b>' . esc_html__('Variables:', 'chat-help') . '</b> ' . esc_html__('Use {number}, {group}, {title}, {currentTitle}, {url} to insert the assigned number/group, page title, current title, or current URL.', 'chat-help') . '</div><h4 class="chat-help-info-label" style="margin-bottom: 10px;">' . esc_html__('Retrieving Cookies & URL Parameters', 'chat-help') . '</h4><div style="margin-bottom: 10px;"><b>' . esc_html__('URL Parameters:', 'chat-help') . '</b> ' . esc_html__('Wrap the parameter name in single square brackets [ ] to insert its value. Missing parameters return blank.', 'chat-help') . '</b><br />' . esc_html__('Example:', 'chat-help') . ' [gclid], [utm_source]</div><div style="margin-bottom: 10px;"><b>' . esc_html__('Cookies:', 'chat-help') . '</b> ' . esc_html__('Wrap the cookie name in double square brackets [[ ]] to insert its value. Missing cookies return blank.', 'chat-help') . '<br />' . esc_html__('Example:', 'chat-help') . ' [[_ga]]</div>'),
                        'fields'  => array(
                            array(
                                'id'    => 'parameter_label',
                                'type'  => 'text',
                                'title' => esc_html__('Event Parameter', 'chat-help'),
                            ),
                            array(
                                'id'    => 'parameter_value',
                                'type'  => 'text',
                                'title' => esc_html__('Value', 'chat-help'),
                            ),
                        ),
                        'default' => array(
                            array(
                                'parameter_label' => esc_html('number', 'chat-help'),
                                'parameter_value' => esc_html('{number}', 'chat-help'),
                            ),
                            array(
                                'parameter_label' => esc_html('title', 'chat-help'),
                                'parameter_value' => esc_html('{title}', 'chat-help'),
                            ),
                            array(
                                'parameter_label' => esc_html('url', 'chat-help'),
                                'parameter_value' => esc_html('{url}', 'chat-help'),
                            ),
                        ),
                        'dependency' =>  array('google_analytics',   '==', 'true'),
                    ),
                    array(
                        'id'      => 'analytics_lead_event',
                        'type'    => 'switcher',
                        'title'   => esc_html__('Lead Event on Form Submit', 'chat-help'),
                        'default' => true,
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Also send an event when a visitor submits a chat form, so you can count leads apart from clicks. Meta Pixel receives it as the standard Lead event.', 'chat-help') . '</div>',
                    ),
                    array(
                        'id'      => 'analytics_lead_event_name',
                        'type'    => 'text',
                        'title'   => esc_html__('Lead Event Name', 'chat-help'),
                        'default' => 'generate_lead',
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('generate_lead is the event Google Analytics 4 recommends for leads.', 'chat-help') . '</div>',
                        'dependency' =>  array('google_analytics|analytics_lead_event', '==|==', 'true|true'),
                    ),
                    array(
                        'type'    => 'heading',
                        'content' => esc_html__('Meta Pixel', 'chat-help'),
                    ),
                    array(
                        'id'      => 'meta_pixel',
                        'type'    => 'switcher',
                        'title'   => esc_html__('Meta Pixel', 'chat-help'),
                        'default' => false,
                        'title_help' =>
                        '<div class="chat-help-info-label">' . esc_html__('Send an event to your Meta (Facebook) Pixel when a visitor clicks a chat button. The Pixel itself must already be on your site: ChatHelp does not load it.', 'chat-help') . '</div>',
                    ),
                    array(
                        'id'      => 'meta_pixel_event',
                        'type'    => 'button_set',
                        'title'   => esc_html__('Pixel Event', 'chat-help'),
                        'options' => array(
                            'Contact' => esc_html__('Contact (standard)', 'chat-help'),
                            'custom'  => esc_html__('Custom event', 'chat-help'),
                        ),
                        'default' => 'Contact',
                        'dependency' =>  array('meta_pixel', '==', 'true'),
                    ),
                    array(
                        'id'      => 'meta_pixel_custom_event',
                        'type'    => 'text',
                        'title'   => esc_html__('Custom Event Name', 'chat-help'),
                        'default' => 'ChatHelpClick',
                        'dependency' =>  array('meta_pixel|meta_pixel_event', '==|==', 'true|custom'),
                    ),
                )
            )
        );
    }
}

import {
	AlignmentToolbar,
	BlockControls,
	InspectorControls,
	MediaUpload,
	PanelColorSettings,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	BorderBoxControl,
	BoxControl,
	Button,
	ComboboxControl,
	PanelBody,
	__experimentalSpacer as Spacer,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import classnames from 'classnames';
import './editor.scss';
const agentImage = require('./images/user.jpg');

const { SelectControl, TextControl, RangeControl } = wp.components;

const timezones = [
	{
		value: 'Africa/Abidjan',
		label: __('Africa/Abidjan', 'chat-help'),
	},
	{
		value: 'Africa/Accra',
		label: __('Africa/Accra', 'chat-help'),
	},
	{
		value: 'Africa/Addis_Ababa',
		label: __('Africa/Addis_Ababa', 'chat-help'),
	},
	{
		value: 'Africa/Algiers',
		label: __('Africa/Algiers', 'chat-help'),
	},
	{
		value: 'Africa/Asmara',
		label: __('Africa/Asmara', 'chat-help'),
	},
	{
		value: 'Africa/Asmera',
		label: __('Africa/Asmera', 'chat-help'),
	},
	{
		value: 'Africa/Bamako',
		label: __('Africa/Bamako', 'chat-help'),
	},
	{
		value: 'Africa/Bangui',
		label: __('Africa/Bangui', 'chat-help'),
	},
	{
		value: 'Africa/Banjul',
		label: __('Africa/Banjul', 'chat-help'),
	},
	{
		value: 'Africa/Bissau',
		label: __('Africa/Bissau', 'chat-help'),
	},
	{
		value: 'Africa/Blantyre',
		label: __('Africa/Blantyre', 'chat-help'),
	},
	{
		value: 'Africa/Brazzaville',
		label: __('Africa/Brazzaville', 'chat-help'),
	},
	{
		value: 'Africa/Bujumbura',
		label: __('Africa/Bujumbura', 'chat-help'),
	},
	{
		value: 'Africa/Cairo',
		label: __('Africa/Cairo', 'chat-help'),
	},
	{
		value: 'Africa/Casablanca',
		label: __('Africa/Casablanca', 'chat-help'),
	},
	{
		value: 'Africa/Ceuta',
		label: __('Africa/Ceuta', 'chat-help'),
	},
	{
		value: 'Africa/Conakry',
		label: __('Africa/Conakry', 'chat-help'),
	},
	{
		value: 'Africa/Dakar',
		label: __('Africa/Dakar', 'chat-help'),
	},
	{
		value: 'Africa/Dar_es_Salaam',
		label: __('Africa/Dar_es_Salaam', 'chat-help'),
	},
	{
		value: 'Africa/Djibouti',
		label: __('Africa/Djibouti', 'chat-help'),
	},
	{
		value: 'Africa/Douala',
		label: __('Africa/Douala', 'chat-help'),
	},
	{
		value: 'Africa/El_Aaiun',
		label: __('Africa/El_Aaiun', 'chat-help'),
	},
	{
		value: 'Africa/Freetown',
		label: __('Africa/Freetown', 'chat-help'),
	},
	{
		value: 'Africa/Gaborone',
		label: __('Africa/Gaborone', 'chat-help'),
	},
	{
		value: 'Africa/Harare',
		label: __('Africa/Harare', 'chat-help'),
	},
	{
		value: 'Africa/Johannesburg',
		label: __('Africa/Johannesburg', 'chat-help'),
	},
	{
		value: 'Africa/Juba',
		label: __('Africa/Juba', 'chat-help'),
	},
	{
		value: 'Africa/Kampala',
		label: __('Africa/Kampala', 'chat-help'),
	},
	{
		value: 'Africa/Khartoum',
		label: __('Africa/Khartoum', 'chat-help'),
	},
	{
		value: 'Africa/Kigali',
		label: __('Africa/Kigali', 'chat-help'),
	},
	{
		value: 'Africa/Kinshasa',
		label: __('Africa/Kinshasa', 'chat-help'),
	},
	{
		value: 'Africa/Lagos',
		label: __('Africa/Lagos', 'chat-help'),
	},
	{
		value: 'Africa/Libreville',
		label: __('Africa/Libreville', 'chat-help'),
	},
	{
		value: 'Africa/Lome',
		label: __('Africa/Lome', 'chat-help'),
	},
	{
		value: 'Africa/Luanda',
		label: __('Africa/Luanda', 'chat-help'),
	},
	{
		value: 'Africa/Lubumbashi',
		label: __('Africa/Lubumbashi', 'chat-help'),
	},
	{
		value: 'Africa/Lusaka',
		label: __('Africa/Lusaka', 'chat-help'),
	},
	{
		value: 'Africa/Malabo',
		label: __('Africa/Malabo', 'chat-help'),
	},
	{
		value: 'Africa/Maputo',
		label: __('Africa/Maputo', 'chat-help'),
	},
	{
		value: 'Africa/Maseru',
		label: __('Africa/Maseru', 'chat-help'),
	},
	{
		value: 'Africa/Mbabane',
		label: __('Africa/Mbabane', 'chat-help'),
	},
	{
		value: 'Africa/Mogadishu',
		label: __('Africa/Mogadishu', 'chat-help'),
	},
	{
		value: 'Africa/Monrovia',
		label: __('Africa/Monrovia', 'chat-help'),
	},
	{
		value: 'Africa/Nairobi',
		label: __('Africa/Nairobi', 'chat-help'),
	},
	{
		value: 'Africa/Ndjamena',
		label: __('Africa/Ndjamena', 'chat-help'),
	},
	{
		value: 'Africa/Niamey',
		label: __('Africa/Niamey', 'chat-help'),
	},
	{
		value: 'Africa/Nouakchott',
		label: __('Africa/Nouakchott', 'chat-help'),
	},
	{
		value: 'Africa/Ouagadougou',
		label: __('Africa/Ouagadougou', 'chat-help'),
	},
	{
		value: 'Africa/Porto-Novo',
		label: __('Africa/Porto-Novo', 'chat-help'),
	},
	{
		value: 'Africa/Sao_Tome',
		label: __('Africa/Sao_Tome', 'chat-help'),
	},
	{
		value: 'Africa/Timbuktu',
		label: __('Africa/Timbuktu', 'chat-help'),
	},
	{
		value: 'Africa/Tripoli',
		label: __('Africa/Tripoli', 'chat-help'),
	},
	{
		value: 'Africa/Tunis',
		label: __('Africa/Tunis', 'chat-help'),
	},
	{
		value: 'Africa/Windhoek',
		label: __('Africa/Windhoek', 'chat-help'),
	},
	{
		value: 'America/Adak',
		label: __('America/Adak', 'chat-help'),
	},
	{
		value: 'America/Anchorage',
		label: __('America/Anchorage', 'chat-help'),
	},
	{
		value: 'America/Anguilla',
		label: __('America/Anguilla', 'chat-help'),
	},
	{
		value: 'America/Antigua',
		label: __('America/Antigua', 'chat-help'),
	},
	{
		value: 'America/Araguaina',
		label: __('America/Araguaina', 'chat-help'),
	},
	{
		value: 'America/Argentina/Buenos_Aires',
		label: __('America/Argentina/Buenos_Aires', 'chat-help'),
	},
	{
		value: 'America/Argentina/Catamarca',
		label: __('America/Argentina/Catamarca', 'chat-help'),
	},
	{
		value: 'America/Argentina/ComodRivadavia',
		label: __('America/Argentina/ComodRivadavia', 'chat-help'),
	},
	{
		value: 'America/Argentina/Cordoba',
		label: __('America/Argentina/Cordoba', 'chat-help'),
	},
	{
		value: 'America/Argentina/Jujuy',
		label: __('America/Argentina/Jujuy', 'chat-help'),
	},
	{
		value: 'America/Argentina/La_Rioja',
		label: __('America/Argentina/La_Rioja', 'chat-help'),
	},
	{
		value: 'America/Argentina/Mendoza',
		label: __('America/Argentina/Mendoza', 'chat-help'),
	},
	{
		value: 'America/Argentina/Rio_Gallegos',
		label: __('America/Argentina/Rio_Gallegos', 'chat-help'),
	},
	{
		value: 'America/Argentina/Salta',
		label: __('America/Argentina/Salta', 'chat-help'),
	},
	{
		value: 'America/Argentina/San_Juan',
		label: __('America/Argentina/San_Juan', 'chat-help'),
	},
	{
		value: 'America/Argentina/San_Luis',
		label: __('America/Argentina/San_Luis', 'chat-help'),
	},
	{
		value: 'America/Argentina/Tucuman',
		label: __('America/Argentina/Tucuman', 'chat-help'),
	},
	{
		value: 'America/Argentina/Ushuaia',
		label: __('America/Argentina/Ushuaia', 'chat-help'),
	},
	{
		value: 'America/Aruba',
		label: __('America/Aruba', 'chat-help'),
	},
	{
		value: 'America/Asuncion',
		label: __('America/Asuncion', 'chat-help'),
	},
	{
		value: 'America/Atikokan',
		label: __('America/Atikokan', 'chat-help'),
	},
	{
		value: 'America/Atka',
		label: __('America/Atka', 'chat-help'),
	},
	{
		value: 'America/Bahia',
		label: __('America/Bahia', 'chat-help'),
	},
	{
		value: 'America/Bahia_Banderas',
		label: __('America/Bahia_Banderas', 'chat-help'),
	},
	{
		value: 'America/Barbados',
		label: __('America/Barbados', 'chat-help'),
	},
	{
		value: 'America/Belem',
		label: __('America/Belem', 'chat-help'),
	},
	{
		value: 'America/Belize',
		label: __('America/Belize', 'chat-help'),
	},
	{
		value: 'America/Blanc-Sablon',
		label: __('America/Blanc-Sablon', 'chat-help'),
	},
	{
		value: 'America/Boa_Vista',
		label: __('America/Boa_Vista', 'chat-help'),
	},
	{
		value: 'America/Bogota',
		label: __('America/Bogota', 'chat-help'),
	},
	{
		value: 'America/Boise',
		label: __('America/Boise', 'chat-help'),
	},
	{
		value: 'America/Buenos_Aires',
		label: __('America/Buenos_Aires', 'chat-help'),
	},
	{
		value: 'America/Cambridge_Bay',
		label: __('America/Cambridge_Bay', 'chat-help'),
	},
	{
		value: 'America/Campo_Grande',
		label: __('America/Campo_Grande', 'chat-help'),
	},
	{
		value: 'America/Cancun',
		label: __('America/Cancun', 'chat-help'),
	},
	{
		value: 'America/Caracas',
		label: __('America/Caracas', 'chat-help'),
	},
	{
		value: 'America/Catamarca',
		label: __('America/Catamarca', 'chat-help'),
	},
	{
		value: 'America/Cayenne',
		label: __('America/Cayenne', 'chat-help'),
	},
	{
		value: 'America/Cayman',
		label: __('America/Cayman', 'chat-help'),
	},
	{
		value: 'America/Chicago',
		label: __('America/Chicago', 'chat-help'),
	},
	{
		value: 'America/Chihuahua',
		label: __('America/Chihuahua', 'chat-help'),
	},
	{
		value: 'America/Coral_Harbour',
		label: __('America/Coral_Harbour', 'chat-help'),
	},
	{
		value: 'America/Cordoba',
		label: __('America/Cordoba', 'chat-help'),
	},
	{
		value: 'America/Costa_Rica',
		label: __('America/Costa_Rica', 'chat-help'),
	},
	{
		value: 'America/Creston',
		label: __('America/Creston', 'chat-help'),
	},
	{
		value: 'America/Cuiaba',
		label: __('America/Cuiaba', 'chat-help'),
	},
	{
		value: 'America/Curacao',
		label: __('America/Curacao', 'chat-help'),
	},
	{
		value: 'America/Danmarkshavn',
		label: __('America/Danmarkshavn', 'chat-help'),
	},
	{
		value: 'America/Dawson',
		label: __('America/Dawson', 'chat-help'),
	},
	{
		value: 'America/Dawson_Creek',
		label: __('America/Dawson_Creek', 'chat-help'),
	},
	{
		value: 'America/Denver',
		label: __('America/Denver', 'chat-help'),
	},
	{
		value: 'America/Detroit',
		label: __('America/Detroit', 'chat-help'),
	},
	{
		value: 'America/Dominica',
		label: __('America/Dominica', 'chat-help'),
	},
	{
		value: 'America/Edmonton',
		label: __('America/Edmonton', 'chat-help'),
	},
	{
		value: 'America/Eirunepe',
		label: __('America/Eirunepe', 'chat-help'),
	},
	{
		value: 'America/El_Salvador',
		label: __('America/El_Salvador', 'chat-help'),
	},
	{
		value: 'America/Ensenada',
		label: __('America/Ensenada', 'chat-help'),
	},
	{
		value: 'America/Fort_Nelson',
		label: __('America/Fort_Nelson', 'chat-help'),
	},
	{
		value: 'America/Fort_Wayne',
		label: __('America/Fort_Wayne', 'chat-help'),
	},
	{
		value: 'America/Fortaleza',
		label: __('America/Fortaleza', 'chat-help'),
	},
	{
		value: 'America/Glace_Bay',
		label: __('America/Glace_Bay', 'chat-help'),
	},
	{
		value: 'America/Godthab',
		label: __('America/Godthab', 'chat-help'),
	},
	{
		value: 'America/Goose_Bay',
		label: __('America/Goose_Bay', 'chat-help'),
	},
	{
		value: 'America/Grand_Turk',
		label: __('America/Grand_Turk', 'chat-help'),
	},
	{
		value: 'America/Grenada',
		label: __('America/Grenada', 'chat-help'),
	},
	{
		value: 'America/Guadeloupe',
		label: __('America/Guadeloupe', 'chat-help'),
	},
	{
		value: 'America/Guatemala',
		label: __('America/Guatemala', 'chat-help'),
	},
	{
		value: 'America/Guayaquil',
		label: __('America/Guayaquil', 'chat-help'),
	},
	{
		value: 'America/Guyana',
		label: __('America/Guyana', 'chat-help'),
	},
	{
		value: 'America/Halifax',
		label: __('America/Halifax', 'chat-help'),
	},
	{
		value: 'America/Havana',
		label: __('America/Havana', 'chat-help'),
	},
	{
		value: 'America/Hermosillo',
		label: __('America/Hermosillo', 'chat-help'),
	},
	{
		value: 'America/Indiana/Indianapolis',
		label: __('America/Indiana/Indianapolis', 'chat-help'),
	},
	{
		value: 'America/Indiana/Knox',
		label: __('America/Indiana/Knox', 'chat-help'),
	},
	{
		value: 'America/Indiana/Marengo',
		label: __('America/Indiana/Marengo', 'chat-help'),
	},
	{
		value: 'America/Indiana/Petersburg',
		label: __('America/Indiana/Petersburg', 'chat-help'),
	},
	{
		value: 'America/Indiana/Tell_City',
		label: __('America/Indiana/Tell_City', 'chat-help'),
	},
	{
		value: 'America/Indiana/Vevay',
		label: __('America/Indiana/Vevay', 'chat-help'),
	},
	{
		value: 'America/Indiana/Vincennes',
		label: __('America/Indiana/Vincennes', 'chat-help'),
	},
	{
		value: 'America/Indiana/Winamac',
		label: __('America/Indiana/Winamac', 'chat-help'),
	},
	{
		value: 'America/Indianapolis',
		label: __('America/Indianapolis', 'chat-help'),
	},
	{
		value: 'America/Inuvik',
		label: __('America/Inuvik', 'chat-help'),
	},
	{
		value: 'America/Iqaluit',
		label: __('America/Iqaluit', 'chat-help'),
	},
	{
		value: 'America/Jamaica',
		label: __('America/Jamaica', 'chat-help'),
	},
	{
		value: 'America/Jujuy',
		label: __('America/Jujuy', 'chat-help'),
	},
	{
		value: 'America/Juneau',
		label: __('America/Juneau', 'chat-help'),
	},
	{
		value: 'America/Kentucky/Louisville',
		label: __('America/Kentucky/Louisville', 'chat-help'),
	},
	{
		value: 'America/Kentucky/Monticello',
		label: __('America/Kentucky/Monticello', 'chat-help'),
	},
	{
		value: 'America/Knox_IN',
		label: __('America/Knox_IN', 'chat-help'),
	},
	{
		value: 'America/Kralendijk',
		label: __('America/Kralendijk', 'chat-help'),
	},
	{
		value: 'America/La_Paz',
		label: __('America/La_Paz', 'chat-help'),
	},
	{
		value: 'America/Lima',
		label: __('America/Lima', 'chat-help'),
	},
	{
		value: 'America/Los_Angeles',
		label: __('America/Los_Angeles', 'chat-help'),
	},
	{
		value: 'America/Louisville',
		label: __('America/Louisville', 'chat-help'),
	},
	{
		value: 'America/Lower_Princes',
		label: __('America/Lower_Princes', 'chat-help'),
	},
	{
		value: 'America/Maceio',
		label: __('America/Maceio', 'chat-help'),
	},
	{
		value: 'America/Managua',
		label: __('America/Managua', 'chat-help'),
	},
	{
		value: 'America/Manaus',
		label: __('America/Manaus', 'chat-help'),
	},
	{
		value: 'America/Marigot',
		label: __('America/Marigot', 'chat-help'),
	},
	{
		value: 'America/Martinique',
		label: __('America/Martinique', 'chat-help'),
	},
	{
		value: 'America/Matamoros',
		label: __('America/Matamoros', 'chat-help'),
	},
	{
		value: 'America/Mazatlan',
		label: __('America/Mazatlan', 'chat-help'),
	},
	{
		value: 'America/Mendoza',
		label: __('America/Mendoza', 'chat-help'),
	},
	{
		value: 'America/Menominee',
		label: __('America/Menominee', 'chat-help'),
	},
	{
		value: 'America/Merida',
		label: __('America/Merida', 'chat-help'),
	},
	{
		value: 'America/Metlakatla',
		label: __('America/Metlakatla', 'chat-help'),
	},
	{
		value: 'America/Mexico_City',
		label: __('America/Mexico_City', 'chat-help'),
	},
	{
		value: 'America/Miquelon',
		label: __('America/Miquelon', 'chat-help'),
	},
	{
		value: 'America/Moncton',
		label: __('America/Moncton', 'chat-help'),
	},
	{
		value: 'America/Monterrey',
		label: __('America/Monterrey', 'chat-help'),
	},
	{
		value: 'America/Montevideo',
		label: __('America/Montevideo', 'chat-help'),
	},
	{
		value: 'America/Montreal',
		label: __('America/Montreal', 'chat-help'),
	},
	{
		value: 'America/Montserrat',
		label: __('America/Montserrat', 'chat-help'),
	},
	{
		value: 'America/Nassau',
		label: __('America/Nassau', 'chat-help'),
	},
	{
		value: 'America/New_York',
		label: __('America/New_York', 'chat-help'),
	},
	{
		value: 'America/Nipigon',
		label: __('America/Nipigon', 'chat-help'),
	},
	{
		value: 'America/Nome',
		label: __('America/Nome', 'chat-help'),
	},
	{
		value: 'America/Noronha',
		label: __('America/Noronha', 'chat-help'),
	},
	{
		value: 'America/North_Dakota/Beulah',
		label: __('America/North_Dakota/Beulah', 'chat-help'),
	},
	{
		value: 'America/North_Dakota/Center',
		label: __('America/North_Dakota/Center', 'chat-help'),
	},
	{
		value: 'America/North_Dakota/New_Salem',
		label: __('America/North_Dakota/New_Salem', 'chat-help'),
	},
	{
		value: 'America/Ojinaga',
		label: __('America/Ojinaga', 'chat-help'),
	},
	{
		value: 'America/Panama',
		label: __('America/Panama', 'chat-help'),
	},
	{
		value: 'America/Pangnirtung',
		label: __('America/Pangnirtung', 'chat-help'),
	},
	{
		value: 'America/Paramaribo',
		label: __('America/Paramaribo', 'chat-help'),
	},
	{
		value: 'America/Phoenix',
		label: __('America/Phoenix', 'chat-help'),
	},
	{
		value: 'America/Port-au-Prince',
		label: __('America/Port-au-Prince', 'chat-help'),
	},
	{
		value: 'America/Port_of_Spain',
		label: __('America/Port_of_Spain', 'chat-help'),
	},
	{
		value: 'America/Porto_Acre',
		label: __('America/Porto_Acre', 'chat-help'),
	},
	{
		value: 'America/Porto_Velho',
		label: __('America/Porto_Velho', 'chat-help'),
	},
	{
		value: 'America/Puerto_Rico',
		label: __('America/Puerto_Rico', 'chat-help'),
	},
	{
		value: 'America/Punta_Arenas',
		label: __('America/Punta_Arenas', 'chat-help'),
	},
	{
		value: 'America/Rainy_River',
		label: __('America/Rainy_River', 'chat-help'),
	},
	{
		value: 'America/Rankin_Inlet',
		label: __('America/Rankin_Inlet', 'chat-help'),
	},
	{
		value: 'America/Recife',
		label: __('America/Recife', 'chat-help'),
	},
	{
		value: 'America/Regina',
		label: __('America/Regina', 'chat-help'),
	},
	{
		value: 'America/Resolute',
		label: __('America/Resolute', 'chat-help'),
	},
	{
		value: 'America/Rio_Branco',
		label: __('America/Rio_Branco', 'chat-help'),
	},
	{
		value: 'America/Rosario',
		label: __('America/Rosario', 'chat-help'),
	},
	{
		value: 'America/Santa_Isabel',
		label: __('America/Santa_Isabel', 'chat-help'),
	},
	{
		value: 'America/Santarem',
		label: __('America/Santarem', 'chat-help'),
	},
	{
		value: 'America/Santiago',
		label: __('America/Santiago', 'chat-help'),
	},
	{
		value: 'America/Santo_Domingo',
		label: __('America/Santo_Domingo', 'chat-help'),
	},
	{
		value: 'America/Sao_Paulo',
		label: __('America/Sao_Paulo', 'chat-help'),
	},
	{
		value: 'America/Scoresbysund',
		label: __('America/Scoresbysund', 'chat-help'),
	},
	{
		value: 'America/Shiprock',
		label: __('America/Shiprock', 'chat-help'),
	},
	{
		value: 'America/Sitka',
		label: __('America/Sitka', 'chat-help'),
	},
	{
		value: 'America/St_Barthelemy',
		label: __('America/St_Barthelemy', 'chat-help'),
	},
	{
		value: 'America/St_Johns',
		label: __('America/St_Johns', 'chat-help'),
	},
	{
		value: 'America/St_Kitts',
		label: __('America/St_Kitts', 'chat-help'),
	},
	{
		value: 'America/St_Lucia',
		label: __('America/St_Lucia', 'chat-help'),
	},
	{
		value: 'America/St_Thomas',
		label: __('America/St_Thomas', 'chat-help'),
	},
	{
		value: 'America/St_Vincent',
		label: __('America/St_Vincent', 'chat-help'),
	},
	{
		value: 'America/Swift_Current',
		label: __('America/Swift_Current', 'chat-help'),
	},
	{
		value: 'America/Tegucigalpa',
		label: __('America/Tegucigalpa', 'chat-help'),
	},
	{
		value: 'America/Thule',
		label: __('America/Thule', 'chat-help'),
	},
	{
		value: 'America/Thunder_Bay',
		label: __('America/Thunder_Bay', 'chat-help'),
	},
	{
		value: 'America/Tijuana',
		label: __('America/Tijuana', 'chat-help'),
	},
	{
		value: 'America/Toronto',
		label: __('America/Toronto', 'chat-help'),
	},
	{
		value: 'America/Tortola',
		label: __('America/Tortola', 'chat-help'),
	},
	{
		value: 'America/Vancouver',
		label: __('America/Vancouver', 'chat-help'),
	},
	{
		value: 'America/Virgin',
		label: __('America/Virgin', 'chat-help'),
	},
	{
		value: 'America/Whitehorse',
		label: __('America/Whitehorse', 'chat-help'),
	},
	{
		value: 'America/Winnipeg',
		label: __('America/Winnipeg', 'chat-help'),
	},
	{
		value: 'America/Yakutat',
		label: __('America/Yakutat', 'chat-help'),
	},
	{
		value: 'America/Yellowknife',
		label: __('America/Yellowknife', 'chat-help'),
	},
	{
		value: 'Antarctica/Casey',
		label: __('Antarctica/Casey', 'chat-help'),
	},
	{
		value: 'Antarctica/Davis',
		label: __('Antarctica/Davis', 'chat-help'),
	},
	{
		value: 'Antarctica/DumontDUrville',
		label: __('Antarctica/DumontDUrville', 'chat-help'),
	},
	{
		value: 'Antarctica/Macquarie',
		label: __('Antarctica/Macquarie', 'chat-help'),
	},
	{
		value: 'Antarctica/Mawson',
		label: __('Antarctica/Mawson', 'chat-help'),
	},
	{
		value: 'Antarctica/McMurdo',
		label: __('Antarctica/McMurdo', 'chat-help'),
	},
	{
		value: 'Antarctica/Palmer',
		label: __('Antarctica/Palmer', 'chat-help'),
	},
	{
		value: 'Antarctica/Rothera',
		label: __('Antarctica/Rothera', 'chat-help'),
	},
	{
		value: 'Antarctica/South_Pole',
		label: __('Antarctica/South_Pole', 'chat-help'),
	},
	{
		value: 'Antarctica/Syowa',
		label: __('Antarctica/Syowa', 'chat-help'),
	},
	{
		value: 'Antarctica/Troll',
		label: __('Antarctica/Troll', 'chat-help'),
	},
	{
		value: 'Antarctica/Vostok',
		label: __('Antarctica/Vostok', 'chat-help'),
	},
	{
		value: 'Arctic/Longyearbyen',
		label: __('Arctic/Longyearbyen', 'chat-help'),
	},
	{
		value: 'Asia/Aden',
		label: __('Asia/Aden', 'chat-help'),
	},
	{
		value: 'Asia/Almaty',
		label: __('Asia/Almaty', 'chat-help'),
	},
	{
		value: 'Asia/Amman',
		label: __('Asia/Amman', 'chat-help'),
	},
	{
		value: 'Asia/Anadyr',
		label: __('Asia/Anadyr', 'chat-help'),
	},
	{
		value: 'Asia/Aqtau',
		label: __('Asia/Aqtau', 'chat-help'),
	},
	{
		value: 'Asia/Aqtobe',
		label: __('Asia/Aqtobe', 'chat-help'),
	},
	{
		value: 'Asia/Ashgabat',
		label: __('Asia/Ashgabat', 'chat-help'),
	},
	{
		value: 'Asia/Ashkhabad',
		label: __('Asia/Ashkhabad', 'chat-help'),
	},
	{
		value: 'Asia/Atyrau',
		label: __('Asia/Atyrau', 'chat-help'),
	},
	{
		value: 'Asia/Baghdad',
		label: __('Asia/Baghdad', 'chat-help'),
	},
	{
		value: 'Asia/Bahrain',
		label: __('Asia/Bahrain', 'chat-help'),
	},
	{
		value: 'Asia/Baku',
		label: __('Asia/Baku', 'chat-help'),
	},
	{
		value: 'Asia/Bangkok',
		label: __('Asia/Bangkok', 'chat-help'),
	},
	{
		value: 'Asia/Barnaul',
		label: __('Asia/Barnaul', 'chat-help'),
	},
	{
		value: 'Asia/Beirut',
		label: __('Asia/Beirut', 'chat-help'),
	},
	{
		value: 'Asia/Bishkek',
		label: __('Asia/Bishkek', 'chat-help'),
	},
	{
		value: 'Asia/Brunei',
		label: __('Asia/Brunei', 'chat-help'),
	},
	{
		value: 'Asia/Calcutta',
		label: __('Asia/Calcutta', 'chat-help'),
	},
	{
		value: 'Asia/Chita',
		label: __('Asia/Chita', 'chat-help'),
	},
	{
		value: 'Asia/Choibalsan',
		label: __('Asia/Choibalsan', 'chat-help'),
	},
	{
		value: 'Asia/Chongqing',
		label: __('Asia/Chongqing', 'chat-help'),
	},
	{
		value: 'Asia/Chungking',
		label: __('Asia/Chungking', 'chat-help'),
	},
	{
		value: 'Asia/Colombo',
		label: __('Asia/Colombo', 'chat-help'),
	},
	{
		value: 'Asia/Dacca',
		label: __('Asia/Dacca', 'chat-help'),
	},
	{
		value: 'Asia/Damascus',
		label: __('Asia/Damascus', 'chat-help'),
	},
	{
		value: 'Asia/Dhaka',
		label: __('Asia/Dhaka', 'chat-help'),
	},
	{
		value: 'Asia/Dili',
		label: __('Asia/Dili', 'chat-help'),
	},
	{
		value: 'Asia/Dubai',
		label: __('Asia/Dubai', 'chat-help'),
	},
	{
		value: 'Asia/Dushanbe',
		label: __('Asia/Dushanbe', 'chat-help'),
	},
	{
		value: 'Asia/Famagusta',
		label: __('Asia/Famagusta', 'chat-help'),
	},
	{
		value: 'Asia/Gaza',
		label: __('Asia/Gaza', 'chat-help'),
	},
	{
		value: 'Asia/Harbin',
		label: __('Asia/Harbin', 'chat-help'),
	},
	{
		value: 'Asia/Hebron',
		label: __('Asia/Hebron', 'chat-help'),
	},
	{
		value: 'Asia/Ho_Chi_Minh',
		label: __('Asia/Ho_Chi_Minh', 'chat-help'),
	},
	{
		value: 'Asia/Hong_Kong',
		label: __('Asia/Hong_Kong', 'chat-help'),
	},
	{
		value: 'Asia/Hovd',
		label: __('Asia/Hovd', 'chat-help'),
	},
	{
		value: 'Asia/Irkutsk',
		label: __('Asia/Irkutsk', 'chat-help'),
	},
	{
		value: 'Asia/Istanbul',
		label: __('Asia/Istanbul', 'chat-help'),
	},
	{
		value: 'Asia/Jakarta',
		label: __('Asia/Jakarta', 'chat-help'),
	},
	{
		value: 'Asia/Jayapura',
		label: __('Asia/Jayapura', 'chat-help'),
	},
	{
		value: 'Asia/Jerusalem',
		label: __('Asia/Jerusalem', 'chat-help'),
	},
	{
		value: 'Asia/Kabul',
		label: __('Asia/Kabul', 'chat-help'),
	},
	{
		value: 'Asia/Kamchatka',
		label: __('Asia/Kamchatka', 'chat-help'),
	},
	{
		value: 'Asia/Karachi',
		label: __('Asia/Karachi', 'chat-help'),
	},
	{
		value: 'Asia/Kashgar',
		label: __('Asia/Kashgar', 'chat-help'),
	},
	{
		value: 'Asia/Kathmandu',
		label: __('Asia/Kathmandu', 'chat-help'),
	},
	{
		value: 'Asia/Katmandu',
		label: __('Asia/Katmandu', 'chat-help'),
	},
	{
		value: 'Asia/Khandyga',
		label: __('Asia/Khandyga', 'chat-help'),
	},
	{
		value: 'Asia/Kolkata',
		label: __('Asia/Kolkata', 'chat-help'),
	},
	{
		value: 'Asia/Krasnoyarsk',
		label: __('Asia/Krasnoyarsk', 'chat-help'),
	},
	{
		value: 'Asia/Kuala_Lumpur',
		label: __('Asia/Kuala_Lumpur', 'chat-help'),
	},
	{
		value: 'Asia/Kuching',
		label: __('Asia/Kuching', 'chat-help'),
	},
	{
		value: 'Asia/Kuwait',
		label: __('Asia/Kuwait', 'chat-help'),
	},
	{
		value: 'Asia/Macao',
		label: __('Asia/Macao', 'chat-help'),
	},
	{
		value: 'Asia/Macau',
		label: __('Asia/Macau', 'chat-help'),
	},
	{
		value: 'Asia/Magadan',
		label: __('Asia/Magadan', 'chat-help'),
	},
	{
		value: 'Asia/Makassar',
		label: __('Asia/Makassar', 'chat-help'),
	},
	{
		value: 'Asia/Manila',
		label: __('Asia/Manila', 'chat-help'),
	},
	{
		value: 'Asia/Muscat',
		label: __('Asia/Muscat', 'chat-help'),
	},
	{
		value: 'Asia/Nicosia',
		label: __('Asia/Nicosia', 'chat-help'),
	},
	{
		value: 'Asia/Novokuznetsk',
		label: __('Asia/Novokuznetsk', 'chat-help'),
	},
	{
		value: 'Asia/Novosibirsk',
		label: __('Asia/Novosibirsk', 'chat-help'),
	},
	{
		value: 'Asia/Omsk',
		label: __('Asia/Omsk', 'chat-help'),
	},
	{
		value: 'Asia/Oral',
		label: __('Asia/Oral', 'chat-help'),
	},
	{
		value: 'Asia/Phnom_Penh',
		label: __('Asia/Phnom_Penh', 'chat-help'),
	},
	{
		value: 'Asia/Pontianak',
		label: __('Asia/Pontianak', 'chat-help'),
	},
	{
		value: 'Asia/Pyongyang',
		label: __('Asia/Pyongyang', 'chat-help'),
	},
	{
		value: 'Asia/Qatar',
		label: __('Asia/Qatar', 'chat-help'),
	},
	{
		value: 'Asia/Qyzylorda',
		label: __('Asia/Qyzylorda', 'chat-help'),
	},
	{
		value: 'Asia/Rangoon',
		label: __('Asia/Rangoon', 'chat-help'),
	},
	{
		value: 'Asia/Riyadh',
		label: __('Asia/Riyadh', 'chat-help'),
	},
	{
		value: 'Asia/Saigon',
		label: __('Asia/Saigon', 'chat-help'),
	},
	{
		value: 'Asia/Sakhalin',
		label: __('Asia/Sakhalin', 'chat-help'),
	},
	{
		value: 'Asia/Samarkand',
		label: __('Asia/Samarkand', 'chat-help'),
	},
	{
		value: 'Asia/Seoul',
		label: __('Asia/Seoul', 'chat-help'),
	},
	{
		value: 'Asia/Shanghai',
		label: __('Asia/Shanghai', 'chat-help'),
	},
	{
		value: 'Asia/Singapore',
		label: __('Asia/Singapore', 'chat-help'),
	},
	{
		value: 'Asia/Srednekolymsk',
		label: __('Asia/Srednekolymsk', 'chat-help'),
	},
	{
		value: 'Asia/Taipei',
		label: __('Asia/Taipei', 'chat-help'),
	},
	{
		value: 'Asia/Tashkent',
		label: __('Asia/Tashkent', 'chat-help'),
	},
	{
		value: 'Asia/Tbilisi',
		label: __('Asia/Tbilisi', 'chat-help'),
	},
	{
		value: 'Asia/Tehran',
		label: __('Asia/Tehran', 'chat-help'),
	},
	{
		value: 'Asia/Tel_Aviv',
		label: __('Asia/Tel_Aviv', 'chat-help'),
	},
	{
		value: 'Asia/Thimbu',
		label: __('Asia/Thimbu', 'chat-help'),
	},
	{
		value: 'Asia/Thimphu',
		label: __('Asia/Thimphu', 'chat-help'),
	},
	{
		value: 'Asia/Tokyo',
		label: __('Asia/Tokyo', 'chat-help'),
	},
	{
		value: 'Asia/Tomsk',
		label: __('Asia/Tomsk', 'chat-help'),
	},
	{
		value: 'Asia/Ujung_Pandang',
		label: __('Asia/Ujung_Pandang', 'chat-help'),
	},
	{
		value: 'Asia/Ulaanbaatar',
		label: __('Asia/Ulaanbaatar', 'chat-help'),
	},
	{
		value: 'Asia/Ulan_Bator',
		label: __('Asia/Ulan_Bator', 'chat-help'),
	},
	{
		value: 'Asia/Urumqi',
		label: __('Asia/Urumqi', 'chat-help'),
	},
	{
		value: 'Asia/Ust-Nera',
		label: __('Asia/Ust-Nera', 'chat-help'),
	},
	{
		value: 'Asia/Vientiane',
		label: __('Asia/Vientiane', 'chat-help'),
	},
	{
		value: 'Asia/Vladivostok',
		label: __('Asia/Vladivostok', 'chat-help'),
	},
	{
		value: 'Asia/Yakutsk',
		label: __('Asia/Yakutsk', 'chat-help'),
	},
	{
		value: 'Asia/Yangon',
		label: __('Asia/Yangon', 'chat-help'),
	},
	{
		value: 'Asia/Yekaterinburg',
		label: __('Asia/Yekaterinburg', 'chat-help'),
	},
	{
		value: 'Asia/Yerevan',
		label: __('Asia/Yerevan', 'chat-help'),
	},
	{
		value: 'Atlantic/Azores',
		label: __('Atlantic/Azores', 'chat-help'),
	},
	{
		value: 'Atlantic/Bermuda',
		label: __('Atlantic/Bermuda', 'chat-help'),
	},
	{
		value: 'Atlantic/Canary',
		label: __('Atlantic/Canary', 'chat-help'),
	},
	{
		value: 'Atlantic/Cape_Verde',
		label: __('Atlantic/Cape_Verde', 'chat-help'),
	},
	{
		value: 'Atlantic/Faeroe',
		label: __('Atlantic/Faeroe', 'chat-help'),
	},
	{
		value: 'Atlantic/Faroe',
		label: __('Atlantic/Faroe', 'chat-help'),
	},
	{
		value: 'Atlantic/Jan_Mayen',
		label: __('Atlantic/Jan_Mayen', 'chat-help'),
	},
	{
		value: 'Atlantic/Madeira',
		label: __('Atlantic/Madeira', 'chat-help'),
	},
	{
		value: 'Atlantic/Reykjavik',
		label: __('Atlantic/Reykjavik', 'chat-help'),
	},
	{
		value: 'Atlantic/South_Georgia',
		label: __('Atlantic/South_Georgia', 'chat-help'),
	},
	{
		value: 'Atlantic/St_Helena',
		label: __('Atlantic/St_Helena', 'chat-help'),
	},
	{
		value: 'Atlantic/Stanley',
		label: __('Atlantic/Stanley', 'chat-help'),
	},
	{
		value: 'Australia/ACT',
		label: __('Australia/ACT', 'chat-help'),
	},
	{
		value: 'Australia/Adelaide',
		label: __('Australia/Adelaide', 'chat-help'),
	},
	{
		value: 'Australia/Brisbane',
		label: __('Australia/Brisbane', 'chat-help'),
	},
	{
		value: 'Australia/Broken_Hill',
		label: __('Australia/Broken_Hill', 'chat-help'),
	},
	{
		value: 'Australia/Canberra',
		label: __('Australia/Canberra', 'chat-help'),
	},
	{
		value: 'Australia/Currie',
		label: __('Australia/Currie', 'chat-help'),
	},
	{
		value: 'Australia/Darwin',
		label: __('Australia/Darwin', 'chat-help'),
	},
	{
		value: 'Australia/Eucla',
		label: __('Australia/Eucla', 'chat-help'),
	},
	{
		value: 'Australia/Hobart',
		label: __('Australia/Hobart', 'chat-help'),
	},
	{
		value: 'Australia/LHI',
		label: __('Australia/LHI', 'chat-help'),
	},
	{
		value: 'Australia/Lindeman',
		label: __('Australia/Lindeman', 'chat-help'),
	},
	{
		value: 'Australia/Lord_Howe',
		label: __('Australia/Lord_Howe', 'chat-help'),
	},
	{
		value: 'Australia/Melbourne',
		label: __('Australia/Melbourne', 'chat-help'),
	},
	{
		value: 'Australia/NSW',
		label: __('Australia/NSW', 'chat-help'),
	},
	{
		value: 'Australia/North',
		label: __('Australia/North', 'chat-help'),
	},
	{
		value: 'Australia/Perth',
		label: __('Australia/Perth', 'chat-help'),
	},
	{
		value: 'Australia/Queensland',
		label: __('Australia/Queensland', 'chat-help'),
	},
	{
		value: 'Australia/South',
		label: __('Australia/South', 'chat-help'),
	},
	{
		value: 'Australia/Sydney',
		label: __('Australia/Sydney', 'chat-help'),
	},
	{
		value: 'Australia/Tasmania',
		label: __('Australia/Tasmania', 'chat-help'),
	},
	{
		value: 'Australia/Victoria',
		label: __('Australia/Victoria', 'chat-help'),
	},
	{
		value: 'Australia/West',
		label: __('Australia/West', 'chat-help'),
	},
	{
		value: 'Australia/Yancowinna',
		label: __('Australia/Yancowinna', 'chat-help'),
	},
	{
		value: 'Brazil/Acre',
		label: __('Brazil/Acre', 'chat-help'),
	},
	{
		value: 'Brazil/DeNoronha',
		label: __('Brazil/DeNoronha', 'chat-help'),
	},
	{
		value: 'Brazil/East',
		label: __('Brazil/East', 'chat-help'),
	},
	{
		value: 'Brazil/West',
		label: __('Brazil/West', 'chat-help'),
	},
	{
		value: 'CET',
		label: __('CET', 'chat-help'),
	},
	{
		value: 'CST6CDT',
		label: __('CST6CDT', 'chat-help'),
	},
	{
		value: 'Canada/Atlantic',
		label: __('Canada/Atlantic', 'chat-help'),
	},
	{
		value: 'Canada/Central',
		label: __('Canada/Central', 'chat-help'),
	},
	{
		value: 'Canada/Eastern',
		label: __('Canada/Eastern', 'chat-help'),
	},
	{
		value: 'Canada/Mountain',
		label: __('Canada/Mountain', 'chat-help'),
	},
	{
		value: 'Canada/Newfoundland',
		label: __('Canada/Newfoundland', 'chat-help'),
	},
	{
		value: 'Canada/Pacific',
		label: __('Canada/Pacific', 'chat-help'),
	},
	{
		value: 'Canada/Saskatchewan',
		label: __('Canada/Saskatchewan', 'chat-help'),
	},
	{
		value: 'Canada/Yukon',
		label: __('Canada/Yukon', 'chat-help'),
	},
	{
		value: 'Chile/Continental',
		label: __('Chile/Continental', 'chat-help'),
	},
	{
		value: 'Chile/EasterIsland',
		label: __('Chile/EasterIsland', 'chat-help'),
	},
	{
		value: 'Cuba',
		label: __('Cuba', 'chat-help'),
	},
	{
		value: 'EET',
		label: __('EET', 'chat-help'),
	},
	{
		value: 'EST',
		label: __('EST', 'chat-help'),
	},
	{
		value: 'EST5EDT',
		label: __('EST5EDT', 'chat-help'),
	},
	{
		value: 'Egypt',
		label: __('Egypt', 'chat-help'),
	},
	{
		value: 'Eire',
		label: __('Eire', 'chat-help'),
	},
	{
		value: 'Etc/GMT',
		label: __('Etc/GMT', 'chat-help'),
	},
	{
		value: 'Etc/GMT+0',
		label: __('Etc/GMT+0', 'chat-help'),
	},
	{
		value: 'Etc/GMT+1',
		label: __('Etc/GMT+1', 'chat-help'),
	},
	{
		value: 'Etc/GMT+10',
		label: __('Etc/GMT+10', 'chat-help'),
	},
	{
		value: 'Etc/GMT+11',
		label: __('Etc/GMT+11', 'chat-help'),
	},
	{
		value: 'Etc/GMT+12',
		label: __('Etc/GMT+12', 'chat-help'),
	},
	{
		value: 'Etc/GMT+2',
		label: __('Etc/GMT+2', 'chat-help'),
	},
	{
		value: 'Etc/GMT+3',
		label: __('Etc/GMT+3', 'chat-help'),
	},
	{
		value: 'Etc/GMT+4',
		label: __('Etc/GMT+4', 'chat-help'),
	},
	{
		value: 'Etc/GMT+5',
		label: __('Etc/GMT+5', 'chat-help'),
	},
	{
		value: 'Etc/GMT+6',
		label: __('Etc/GMT+6', 'chat-help'),
	},
	{
		value: 'Etc/GMT+7',
		label: __('Etc/GMT+7', 'chat-help'),
	},
	{
		value: 'Etc/GMT+8',
		label: __('Etc/GMT+8', 'chat-help'),
	},
	{
		value: 'Etc/GMT+9',
		label: __('Etc/GMT+9', 'chat-help'),
	},
	{
		value: 'Etc/GMT-0',
		label: __('Etc/GMT-0', 'chat-help'),
	},
	{
		value: 'Etc/GMT-1',
		label: __('Etc/GMT-1', 'chat-help'),
	},
	{
		value: 'Etc/GMT-10',
		label: __('Etc/GMT-10', 'chat-help'),
	},
	{
		value: 'Etc/GMT-11',
		label: __('Etc/GMT-11', 'chat-help'),
	},
	{
		value: 'Etc/GMT-12',
		label: __('Etc/GMT-12', 'chat-help'),
	},
	{
		value: 'Etc/GMT-13',
		label: __('Etc/GMT-13', 'chat-help'),
	},
	{
		value: 'Etc/GMT-14',
		label: __('Etc/GMT-14', 'chat-help'),
	},
	{
		value: 'Etc/GMT-2',
		label: __('Etc/GMT-2', 'chat-help'),
	},
	{
		value: 'Etc/GMT-3',
		label: __('Etc/GMT-3', 'chat-help'),
	},
	{
		value: 'Etc/GMT-4',
		label: __('Etc/GMT-4', 'chat-help'),
	},
	{
		value: 'Etc/GMT-5',
		label: __('Etc/GMT-5', 'chat-help'),
	},
	{
		value: 'Etc/GMT-6',
		label: __('Etc/GMT-6', 'chat-help'),
	},
	{
		value: 'Etc/GMT-7',
		label: __('Etc/GMT-7', 'chat-help'),
	},
	{
		value: 'Etc/GMT-8',
		label: __('Etc/GMT-8', 'chat-help'),
	},
	{
		value: 'Etc/GMT-9',
		label: __('Etc/GMT-9', 'chat-help'),
	},
	{
		value: 'Etc/GMT0',
		label: __('Etc/GMT0', 'chat-help'),
	},
	{
		value: 'Etc/Greenwich',
		label: __('Etc/Greenwich', 'chat-help'),
	},
	{
		value: 'Etc/UCT',
		label: __('Etc/UCT', 'chat-help'),
	},
	{
		value: 'Etc/UTC',
		label: __('Etc/UTC', 'chat-help'),
	},
	{
		value: 'Etc/Universal',
		label: __('Etc/Universal', 'chat-help'),
	},
	{
		value: 'Etc/Zulu',
		label: __('Etc/Zulu', 'chat-help'),
	},
	{
		value: 'Europe/Amsterdam',
		label: __('Europe/Amsterdam', 'chat-help'),
	},
	{
		value: 'Europe/Andorra',
		label: __('Europe/Andorra', 'chat-help'),
	},
	{
		value: 'Europe/Astrakhan',
		label: __('Europe/Astrakhan', 'chat-help'),
	},
	{
		value: 'Europe/Athens',
		label: __('Europe/Athens', 'chat-help'),
	},
	{
		value: 'Europe/Belfast',
		label: __('Europe/Belfast', 'chat-help'),
	},
	{
		value: 'Europe/Belgrade',
		label: __('Europe/Belgrade', 'chat-help'),
	},
	{
		value: 'Europe/Berlin',
		label: __('Europe/Berlin', 'chat-help'),
	},
	{
		value: 'Europe/Bratislava',
		label: __('Europe/Bratislava', 'chat-help'),
	},
	{
		value: 'Europe/Brussels',
		label: __('Europe/Brussels', 'chat-help'),
	},
	{
		value: 'Europe/Bucharest',
		label: __('Europe/Bucharest', 'chat-help'),
	},
	{
		value: 'Europe/Budapest',
		label: __('Europe/Budapest', 'chat-help'),
	},
	{
		value: 'Europe/Busingen',
		label: __('Europe/Busingen', 'chat-help'),
	},
	{
		value: 'Europe/Chisinau',
		label: __('Europe/Chisinau', 'chat-help'),
	},
	{
		value: 'Europe/Copenhagen',
		label: __('Europe/Copenhagen', 'chat-help'),
	},
	{
		value: 'Europe/Dublin',
		label: __('Europe/Dublin', 'chat-help'),
	},
	{
		value: 'Europe/Gibraltar',
		label: __('Europe/Gibraltar', 'chat-help'),
	},
	{
		value: 'Europe/Guernsey',
		label: __('Europe/Guernsey', 'chat-help'),
	},
	{
		value: 'Europe/Helsinki',
		label: __('Europe/Helsinki', 'chat-help'),
	},
	{
		value: 'Europe/Isle_of_Man',
		label: __('Europe/Isle_of_Man', 'chat-help'),
	},
	{
		value: 'Europe/Istanbul',
		label: __('Europe/Istanbul', 'chat-help'),
	},
	{
		value: 'Europe/Jersey',
		label: __('Europe/Jersey', 'chat-help'),
	},
	{
		value: 'Europe/Kaliningrad',
		label: __('Europe/Kaliningrad', 'chat-help'),
	},
	{
		value: 'Europe/Kiev',
		label: __('Europe/Kiev', 'chat-help'),
	},
	{
		value: 'Europe/Kirov',
		label: __('Europe/Kirov', 'chat-help'),
	},
	{
		value: 'Europe/Lisbon',
		label: __('Europe/Lisbon', 'chat-help'),
	},
	{
		value: 'Europe/Ljubljana',
		label: __('Europe/Ljubljana', 'chat-help'),
	},
	{
		value: 'Europe/London',
		label: __('Europe/London', 'chat-help'),
	},
	{
		value: 'Europe/Luxembourg',
		label: __('Europe/Luxembourg', 'chat-help'),
	},
	{
		value: 'Europe/Madrid',
		label: __('Europe/Madrid', 'chat-help'),
	},
	{
		value: 'Europe/Malta',
		label: __('Europe/Malta', 'chat-help'),
	},
	{
		value: 'Europe/Mariehamn',
		label: __('Europe/Mariehamn', 'chat-help'),
	},
	{
		value: 'Europe/Minsk',
		label: __('Europe/Minsk', 'chat-help'),
	},
	{
		value: 'Europe/Monaco',
		label: __('Europe/Monaco', 'chat-help'),
	},
	{
		value: 'Europe/Moscow',
		label: __('Europe/Moscow', 'chat-help'),
	},
	{
		value: 'Europe/Nicosia',
		label: __('Europe/Nicosia', 'chat-help'),
	},
	{
		value: 'Europe/Oslo',
		label: __('Europe/Oslo', 'chat-help'),
	},
	{
		value: 'Europe/Paris',
		label: __('Europe/Paris', 'chat-help'),
	},
	{
		value: 'Europe/Podgorica',
		label: __('Europe/Podgorica', 'chat-help'),
	},
	{
		value: 'Europe/Prague',
		label: __('Europe/Prague', 'chat-help'),
	},
	{
		value: 'Europe/Riga',
		label: __('Europe/Riga', 'chat-help'),
	},
	{
		value: 'Europe/Rome',
		label: __('Europe/Rome', 'chat-help'),
	},
	{
		value: 'Europe/Samara',
		label: __('Europe/Samara', 'chat-help'),
	},
	{
		value: 'Europe/San_Marino',
		label: __('Europe/San_Marino', 'chat-help'),
	},
	{
		value: 'Europe/Sarajevo',
		label: __('Europe/Sarajevo', 'chat-help'),
	},
	{
		value: 'Europe/Saratov',
		label: __('Europe/Saratov', 'chat-help'),
	},
	{
		value: 'Europe/Simferopol',
		label: __('Europe/Simferopol', 'chat-help'),
	},
	{
		value: 'Europe/Skopje',
		label: __('Europe/Skopje', 'chat-help'),
	},
	{
		value: 'Europe/Sofia',
		label: __('Europe/Sofia', 'chat-help'),
	},
	{
		value: 'Europe/Stockholm',
		label: __('Europe/Stockholm', 'chat-help'),
	},
	{
		value: 'Europe/Tallinn',
		label: __('Europe/Tallinn', 'chat-help'),
	},
	{
		value: 'Europe/Tirane',
		label: __('Europe/Tirane', 'chat-help'),
	},
	{
		value: 'Europe/Tiraspol',
		label: __('Europe/Tiraspol', 'chat-help'),
	},
	{
		value: 'Europe/Ulyanovsk',
		label: __('Europe/Ulyanovsk', 'chat-help'),
	},
	{
		value: 'Europe/Uzhgorod',
		label: __('Europe/Uzhgorod', 'chat-help'),
	},
	{
		value: 'Europe/Vaduz',
		label: __('Europe/Vaduz', 'chat-help'),
	},
	{
		value: 'Europe/Vatican',
		label: __('Europe/Vatican', 'chat-help'),
	},
	{
		value: 'Europe/Vienna',
		label: __('Europe/Vienna', 'chat-help'),
	},
	{
		value: 'Europe/Vilnius',
		label: __('Europe/Vilnius', 'chat-help'),
	},
	{
		value: 'Europe/Volgograd',
		label: __('Europe/Volgograd', 'chat-help'),
	},
	{
		value: 'Europe/Warsaw',
		label: __('Europe/Warsaw', 'chat-help'),
	},
	{
		value: 'Europe/Zagreb',
		label: __('Europe/Zagreb', 'chat-help'),
	},
	{
		value: 'Europe/Zaporozhye',
		label: __('Europe/Zaporozhye', 'chat-help'),
	},
	{
		value: 'Europe/Zurich',
		label: __('Europe/Zurich', 'chat-help'),
	},
	{
		value: 'GB',
		label: __('GB', 'chat-help'),
	},
	{
		value: 'GB-Eire',
		label: __('GB-Eire', 'chat-help'),
	},
	{
		value: 'GMT',
		label: __('GMT', 'chat-help'),
	},
	{
		value: 'GMT+0',
		label: __('GMT+0', 'chat-help'),
	},
	{
		value: 'GMT-0',
		label: __('GMT-0', 'chat-help'),
	},
	{
		value: 'GMT0',
		label: __('GMT0', 'chat-help'),
	},
	{
		value: 'Greenwich',
		label: __('Greenwich', 'chat-help'),
	},
	{
		value: 'HST',
		label: __('HST', 'chat-help'),
	},
	{
		value: 'Hongkong',
		label: __('Hongkong', 'chat-help'),
	},
	{
		value: 'Iceland',
		label: __('Iceland', 'chat-help'),
	},
	{
		value: 'Indian/Antananarivo',
		label: __('Indian/Antananarivo', 'chat-help'),
	},
	{
		value: 'Indian/Chagos',
		label: __('Indian/Chagos', 'chat-help'),
	},
	{
		value: 'Indian/Christmas',
		label: __('Indian/Christmas', 'chat-help'),
	},
	{
		value: 'Indian/Cocos',
		label: __('Indian/Cocos', 'chat-help'),
	},
	{
		value: 'Indian/Comoro',
		label: __('Indian/Comoro', 'chat-help'),
	},
	{
		value: 'Indian/Kerguelen',
		label: __('Indian/Kerguelen', 'chat-help'),
	},
	{
		value: 'Indian/Mahe',
		label: __('Indian/Mahe', 'chat-help'),
	},
	{
		value: 'Indian/Maldives',
		label: __('Indian/Maldives', 'chat-help'),
	},
	{
		value: 'Indian/Mauritius',
		label: __('Indian/Mauritius', 'chat-help'),
	},
	{
		value: 'Indian/Mayotte',
		label: __('Indian/Mayotte', 'chat-help'),
	},
	{
		value: 'Indian/Reunion',
		label: __('Indian/Reunion', 'chat-help'),
	},
	{
		value: 'Iran',
		label: __('Iran', 'chat-help'),
	},
	{
		value: 'Israel',
		label: __('Israel', 'chat-help'),
	},
	{
		value: 'Jamaica',
		label: __('Jamaica', 'chat-help'),
	},
	{
		value: 'Japan',
		label: __('Japan', 'chat-help'),
	},
	{
		value: 'Kwajalein',
		label: __('Kwajalein', 'chat-help'),
	},
	{
		value: 'Libya',
		label: __('Libya', 'chat-help'),
	},
	{
		value: 'MET',
		label: __('MET', 'chat-help'),
	},
	{
		value: 'MST',
		label: __('MST', 'chat-help'),
	},
	{
		value: 'MST7MDT',
		label: __('MST7MDT', 'chat-help'),
	},
	{
		value: 'Mexico/BajaNorte',
		label: __('Mexico/BajaNorte', 'chat-help'),
	},
	{
		value: 'Mexico/BajaSur',
		label: __('Mexico/BajaSur', 'chat-help'),
	},
	{
		value: 'Mexico/General',
		label: __('Mexico/General', 'chat-help'),
	},
	{
		value: 'NZ',
		label: __('NZ', 'chat-help'),
	},
	{
		value: 'NZ-CHAT',
		label: __('NZ-CHAT', 'chat-help'),
	},
	{
		value: 'Navajo',
		label: __('Navajo', 'chat-help'),
	},
	{
		value: 'PRC',
		label: __('PRC', 'chat-help'),
	},
	{
		value: 'PST8PDT',
		label: __('PST8PDT', 'chat-help'),
	},
	{
		value: 'Pacific/Apia',
		label: __('Pacific/Apia', 'chat-help'),
	},
	{
		value: 'Pacific/Auckland',
		label: __('Pacific/Auckland', 'chat-help'),
	},
	{
		value: 'Pacific/Bougainville',
		label: __('Pacific/Bougainville', 'chat-help'),
	},
	{
		value: 'Pacific/Chatham',
		label: __('Pacific/Chatham', 'chat-help'),
	},
	{
		value: 'Pacific/Chuuk',
		label: __('Pacific/Chuuk', 'chat-help'),
	},
	{
		value: 'Pacific/Easter',
		label: __('Pacific/Easter', 'chat-help'),
	},
	{
		value: 'Pacific/Efate',
		label: __('Pacific/Efate', 'chat-help'),
	},
	{
		value: 'Pacific/Enderbury',
		label: __('Pacific/Enderbury', 'chat-help'),
	},
	{
		value: 'Pacific/Fakaofo',
		label: __('Pacific/Fakaofo', 'chat-help'),
	},
	{
		value: 'Pacific/Fiji',
		label: __('Pacific/Fiji', 'chat-help'),
	},
	{
		value: 'Pacific/Funafuti',
		label: __('Pacific/Funafuti', 'chat-help'),
	},
	{
		value: 'Pacific/Galapagos',
		label: __('Pacific/Galapagos', 'chat-help'),
	},
	{
		value: 'Pacific/Gambier',
		label: __('Pacific/Gambier', 'chat-help'),
	},
	{
		value: 'Pacific/Guadalcanal',
		label: __('Pacific/Guadalcanal', 'chat-help'),
	},
	{
		value: 'Pacific/Guam',
		label: __('Pacific/Guam', 'chat-help'),
	},
	{
		value: 'Pacific/Honolulu',
		label: __('Pacific/Honolulu', 'chat-help'),
	},
	{
		value: 'Pacific/Johnston',
		label: __('Pacific/Johnston', 'chat-help'),
	},
	{
		value: 'Pacific/Kiritimati',
		label: __('Pacific/Kiritimati', 'chat-help'),
	},
	{
		value: 'Pacific/Kosrae',
		label: __('Pacific/Kosrae', 'chat-help'),
	},
	{
		value: 'Pacific/Kwajalein',
		label: __('Pacific/Kwajalein', 'chat-help'),
	},
	{
		value: 'Pacific/Majuro',
		label: __('Pacific/Majuro', 'chat-help'),
	},
	{
		value: 'Pacific/Marquesas',
		label: __('Pacific/Marquesas', 'chat-help'),
	},
	{
		value: 'Pacific/Midway',
		label: __('Pacific/Midway', 'chat-help'),
	},
	{
		value: 'Pacific/Nauru',
		label: __('Pacific/Nauru', 'chat-help'),
	},
	{
		value: 'Pacific/Niue',
		label: __('Pacific/Niue', 'chat-help'),
	},
	{
		value: 'Pacific/Norfolk',
		label: __('Pacific/Norfolk', 'chat-help'),
	},
	{
		value: 'Pacific/Noumea',
		label: __('Pacific/Noumea', 'chat-help'),
	},
	{
		value: 'Pacific/Pago_Pago',
		label: __('Pacific/Pago_Pago', 'chat-help'),
	},
	{
		value: 'Pacific/Palau',
		label: __('Pacific/Palau', 'chat-help'),
	},
	{
		value: 'Pacific/Pitcairn',
		label: __('Pacific/Pitcairn', 'chat-help'),
	},
	{
		value: 'Pacific/Pohnpei',
		label: __('Pacific/Pohnpei', 'chat-help'),
	},
	{
		value: 'Pacific/Ponape',
		label: __('Pacific/Ponape', 'chat-help'),
	},
	{
		value: 'Pacific/Port_Moresby',
		label: __('Pacific/Port_Moresby', 'chat-help'),
	},
	{
		value: 'Pacific/Rarotonga',
		label: __('Pacific/Rarotonga', 'chat-help'),
	},
	{
		value: 'Pacific/Saipan',
		label: __('Pacific/Saipan', 'chat-help'),
	},
	{
		value: 'Pacific/Samoa',
		label: __('Pacific/Samoa', 'chat-help'),
	},
	{
		value: 'Pacific/Tahiti',
		label: __('Pacific/Tahiti', 'chat-help'),
	},
	{
		value: 'Pacific/Tarawa',
		label: __('Pacific/Tarawa', 'chat-help'),
	},
	{
		value: 'Pacific/Tongatapu',
		label: __('Pacific/Tongatapu', 'chat-help'),
	},
	{
		value: 'Pacific/Truk',
		label: __('Pacific/Truk', 'chat-help'),
	},
	{
		value: 'Pacific/Wake',
		label: __('Pacific/Wake', 'chat-help'),
	},
	{
		value: 'Pacific/Wallis',
		label: __('Pacific/Wallis', 'chat-help'),
	},
	{
		value: 'Pacific/Yap',
		label: __('Pacific/Yap', 'chat-help'),
	},
	{
		value: 'Poland',
		label: __('Poland', 'chat-help'),
	},
	{
		value: 'Portugal',
		label: __('Portugal', 'chat-help'),
	},
	{
		value: 'ROC',
		label: __('ROC', 'chat-help'),
	},
	{
		value: 'ROK',
		label: __('ROK', 'chat-help'),
	},
	{
		value: 'Singapore',
		label: __('Singapore', 'chat-help'),
	},
	{
		value: 'Turkey',
		label: __('Turkey', 'chat-help'),
	},
	{
		value: 'UCT',
		label: __('UCT', 'chat-help'),
	},
	{
		value: 'US/Alaska',
		label: __('US/Alaska', 'chat-help'),
	},
	{
		value: 'US/Aleutian',
		label: __('US/Aleutian', 'chat-help'),
	},
	{
		value: 'US/Arizona',
		label: __('US/Arizona', 'chat-help'),
	},
	{
		value: 'US/Central',
		label: __('US/Central', 'chat-help'),
	},
	{
		value: 'US/East-Indiana',
		label: __('US/East-Indiana', 'chat-help'),
	},
	{
		value: 'US/Eastern',
		label: __('US/Eastern', 'chat-help'),
	},
	{
		value: 'US/Hawaii',
		label: __('US/Hawaii', 'chat-help'),
	},
	{
		value: 'US/Indiana-Starke',
		label: __('US/Indiana-Starke', 'chat-help'),
	},
	{
		value: 'US/Michigan',
		label: __('US/Michigan', 'chat-help'),
	},
	{
		value: 'US/Mountain',
		label: __('US/Mountain', 'chat-help'),
	},
	{
		value: 'US/Pacific',
		label: __('US/Pacific', 'chat-help'),
	},
	{
		value: 'US/Pacific-New',
		label: __('US/Pacific-New', 'chat-help'),
	},
	{
		value: 'US/Samoa',
		label: __('US/Samoa', 'chat-help'),
	},
	{
		value: 'UTC',
		label: __('UTC', 'chat-help'),
	},
	{
		value: 'Universal',
		label: __('Universal', 'chat-help'),
	},
	{
		value: 'W-SU',
		label: __('W-SU', 'chat-help'),
	},
	{
		value: 'WET',
		label: __('WET', 'chat-help'),
	},
	{
		value: 'Zulu',
		label: __('Zulu', 'chat-help'),
	},
];

export default function Edit(props) {
	const { attributes, setAttributes } = props;

	const {
		buttonSize,
		buttonType,
		text,
		info,
		title,
		online,
		offline,
		textAlignment,
		iconTarget,
		background,
		iconBackground,
		visibility,
		buttonLinkTarget,
		whatsappType,
		numberInput,
		groupInput,
		prefilledMessageInput,
		imageUrl,
		timeZone,
		mondayStart,
		mondayEnd,
		tuesdayStart,
		tuesdayEnd,
		wednesdayStart,
		wednesdayEnd,
		thursdayStart,
		thursdayEnd,
		fridayStart,
		fridayEnd,
		saturdayStart,
		saturdayEnd,
		sundayStart,
		sundayEnd,
		borderRadius,
		icon_borderRadius,
		buttonPadding,
		buttonBorder,
		buttonIconBorder,
		bgColor,
		bgHoverColor,
		textColor,
		textHoverColor,
		iconColor,
		iconHoverColor,
		iconBgColor,
		iconBgHoverColor,
	} = attributes;

	const [filteredOptions, setFilteredOptions] = useState(timezones);

	function onInputChange(value) {
		setFilteredOptions(
			timezones.filter((timezone) =>
				timezone.label.toLowerCase().includes(value.toLowerCase())
			)
		);
	}

	function onFontSizeChange(value) {
		setAttributes({ timeZone: value });
	}
	const onSelectImage = (image) => {
		setAttributes({
			imageUrl: image.url,
		});
	};
	const onChangeAlignment = (newAlignment) => {
		setAttributes({ textAlignment: newAlignment });
	};
	const onChangeText = (newText) => {
		setAttributes({ text: newText });
	};
	const advancedBtnInfo = (newInfo) => {
		setAttributes({ info: newInfo });
	};
	const advancedBtnTitle = (newTitle) => {
		setAttributes({ title: newTitle });
	};
	const advancedBtnOnlineBadge = (newOnline) => {
		setAttributes({ online: newOnline });
	};
	const onIconTarget = (onIconTargets) => {
		setAttributes({ iconTarget: onIconTargets });
	};
	const onIconBackground = (onIconBackgrounds) => {
		setAttributes({ iconBackground: onIconBackgrounds });
	};
	const onButtonLinkTarget = (newLinkTarget) => {
		setAttributes({ buttonLinkTarget: newLinkTarget });
	};

	const textClasses = classnames(`wHelpButtons-align-${textAlignment}`);

	const basicBtn = classnames(`wHelp_button block_btn`);
	const classes = classnames(
		`wHelpButtons wHelp_button wHelp_button_advance block_btn`
	);

	const buttonSizeOptions = [
		{ value: '0.7', label: __('XS', 'chat-help') },
		{ value: '0.8', label: __('S', 'chat-help') },
		{ value: '1', label: __('M', 'chat-help') },
		{ value: '1.2', label: __('L', 'chat-help') },
		{ value: '1.4', label: __('XL', 'chat-help') },
		{ value: '1.6', label: __('XXL', 'chat-help') },
	];
	const buttonTypeOptions = [
		{ value: 'basic-button', label: __('Basic Button', 'chat-help') },
		{
			value: 'advance-button',
			label: __('Advance Button', 'chat-help'),
		},
	];
	const typeOfWhatsapp = [
		{ value: 'number', label: __('Number', 'chat-help') },
		{ value: 'group', label: __('Group', 'chat-help') },
	];
	const visibilityOn = [
		{ value: '', label: __('Everywhere', 'chat-help') },
		{
			value: 'desktop',
			label: __('Desktop only', 'chat-help'),
		},
		{
			value: 'tablet',
			label: __('Tablets only', 'chat-help'),
		},
		{
			value: 'mobile',
			label: __('Mobile and tablets', 'chat-help'),
		},
		{
			value: 'wHelp-mobile-only',
			label: __('Mobile only', 'chat-help'),
		},
	];

	const [values, setValues] = useState({
		top: '5px',
		left: '15px',
		bottom: '5px',
		right: '15px',
	});

	return (
		<>
			<InspectorControls>
				<PanelBody>
					<SelectControl
						label={__('Button Type', 'chat-help')}
						value={buttonType}
						options={buttonTypeOptions}
						onChange={(newButton) =>
							setAttributes({ buttonType: newButton })
						}
					/>
					<SelectControl
						label={__('Type of WhatsApp', 'chat-help')}
						value={whatsappType}
						options={typeOfWhatsapp}
						onChange={(val) => setAttributes({ whatsappType: val })}
					/>
					{whatsappType === 'number' ? (
						<>
							<TextControl
								label={__('Number', 'chat-help')}
								value={numberInput}
								onChange={(val) =>
									setAttributes({ numberInput: val })
								}
								help={__(
									'Add your contact number including country code eg: +880123456789',
									'chat-help'
								)}
							/>
							<TextareaControl
								label={__('Pre-filled Message', 'chat-help')}
								value={prefilledMessageInput}
								placeholder={__(
									'Hi! I have a question about your services.',
									'chat-help'
								)}
								onChange={(val) =>
									setAttributes({
										prefilledMessageInput: val,
									})
								}
								help={__(
									'Write a friendly, pre-filled message users will see when they click the chat bubble. Example: “Hi! I have a question about your services.” This saves them time—and makes starting a conversation feel effortless.',
									'chat-help'
								)}
							/>
						</>
					) : (
						<TextControl
							label={__('Group', 'chat-help')}
							value={groupInput}
							onChange={(val) =>
								setAttributes({ groupInput: val })
							}
							help={__(
								'Add your contact group link',
								'chat-help'
							)}
						/>
					)}
				</PanelBody>
			</InspectorControls>
			<InspectorControls>
				<PanelBody
					title={__('General Settings', 'chat-help')}
					initialOpen={false}
				>
					{buttonType === 'advance-button' ? (
						<>
							<MediaUpload
								label={__('Agent Image', 'chat-help')}
								onSelect={onSelectImage}
								allowedTypes={['image']}
								render={({ open }) => (
									<Button
										onClick={open}
										style={{
											marginBottom: '20px',
											fontSize: '16px',
										}}
									>
										<span
											style={{ marginRight: '5px' }}
											className="dashicons dashicons-cloud-upload"
										></span>{' '}
										Agent photo
									</Button>
								)}
							/>
							<TextControl
								label={__('Agent Info', 'chat-help')}
								value={info}
								onChange={(val) => setAttributes({ info: val })}
								help={__(
									'Write agent name & agent title',
									'chat-help'
								)}
							/>
							<TextControl
								label={__('Button Label', 'chat-help')}
								value={title}
								onChange={(val) =>
									setAttributes({ title: val })
								}
								help={__(
									'Add custom button label',
									'chat-help'
								)}
							/>
							<TextControl
								label={__('Online Badge Text', 'chat-help')}
								value={online}
								onChange={(val) =>
									setAttributes({ online: val })
								}
								help={__(
									'Add custom badge text shown when the agent is online.',
									'chat-help'
								)}
							/>
							<TextControl
								label={__('Offline Badge Text', 'chat-help')}
								value={offline}
								onChange={(val) =>
									setAttributes({ offline: val })
								}
								help={__(
									'Add custom badge text shown when the agent is offline.',
									'chat-help'
								)}
							/>
						</>
					) : (
						<TextControl
							label={__('Button Text', 'chat-help')}
							value={text}
							onChange={(val) => setAttributes({ text: val })}
						/>
					)}
					<ToggleControl
						label={__('Open link in new window', 'chat-help')}
						checked={buttonLinkTarget}
						onChange={onButtonLinkTarget}
					/>
				</PanelBody>
				<PanelBody
					title={__('Chat Settings', 'chat-help')}
					initialOpen={false}
				>
					<ComboboxControl
						label={__('Timezone', 'chat-help')}
						value={timeZone}
						options={filteredOptions}
						onChange={onFontSizeChange}
						onInputChange={onInputChange}
						help={__(
							'When using the date and time from the user browser you can transform it to your current timezone (in case your user is in a different timezone)',
							'chat-help'
						)}
					/>
					<PanelBody
						title={__('Monday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={mondayStart}
							onChange={(val) =>
								setAttributes({ mondayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={mondayEnd}
							onChange={(val) =>
								setAttributes({ mondayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Tuesday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={tuesdayStart}
							onChange={(val) =>
								setAttributes({ tuesdayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={tuesdayEnd}
							onChange={(val) =>
								setAttributes({ tuesdayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Wednesday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={wednesdayStart}
							onChange={(val) =>
								setAttributes({ wednesdayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={wednesdayEnd}
							onChange={(val) =>
								setAttributes({ wednesdayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Thursday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={thursdayStart}
							onChange={(val) =>
								setAttributes({ thursdayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={thursdayEnd}
							onChange={(val) =>
								setAttributes({ thursdayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Friday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={fridayStart}
							onChange={(val) =>
								setAttributes({ fridayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={fridayEnd}
							onChange={(val) =>
								setAttributes({ fridayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Saturday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={saturdayStart}
							onChange={(val) =>
								setAttributes({ saturdayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={saturdayEnd}
							onChange={(val) =>
								setAttributes({ saturdayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
					<PanelBody
						title={__('Sunday', 'chat-help')}
						initialOpen={false}
					>
						<TextControl
							label={__('Start Time', 'chat-help')}
							value={sundayStart}
							onChange={(val) =>
								setAttributes({ sundayStart: val })
							}
							placeholder={__('00:00', 'chat-help')}
						/>
						<TextControl
							label={__('End Time', 'chat-help')}
							value={sundayEnd}
							onChange={(val) =>
								setAttributes({ sundayEnd: val })
							}
							placeholder={__('24:00', 'chat-help')}
						/>
					</PanelBody>
				</PanelBody>

				<PanelBody
					title={__('Button Style', 'chat-help')}
					initialOpen={false}
				>
					<SelectControl
						label={__('Visibility on', 'chat-help')}
						value={visibility}
						options={visibilityOn}
						onChange={(newSize) =>
							setAttributes({ visibility: newSize })
						}
					/>
					<SelectControl
						label={__('Button Size', 'chat-help')}
						value={buttonSize}
						options={buttonSizeOptions}
						onChange={(newSize) =>
							setAttributes({ buttonSize: newSize })
						}
					/>
					<Spacer>
						<RangeControl
							label={__('Border Radius', 'chat-help')}
							value={borderRadius}
							onChange={(paddings) => {
								setAttributes({ borderRadius: paddings });
							}}
							min={5}
							max={100}
						/>
					</Spacer>
					<Spacer>
						<SelectControl
							label={__('Button Size', 'chat-help')}
							value={buttonSize}
							options={buttonSizeOptions}
							onChange={(newSize) =>
								setAttributes({ buttonSize: newSize })
							}
						/>
					</Spacer>
					<Spacer>
						<BoxControl
							label={__('Padding', 'chat-help')}
							values={buttonPadding}
							onChange={(newPadding) =>
								setAttributes({ buttonPadding: newPadding })
							}
							allowReset={false}
						/>
					</Spacer>
					<Spacer>
						<BorderBoxControl
							label={__('Border', 'chat-help')}
							value={buttonBorder}
							onChange={(newBorder) =>
								setAttributes({ buttonBorder: newBorder })
							}
							enableAlpha
							enableStyle
							shouldSanitizeBorder
							withSlider
							min={0}
							max={100}
						/>
					</Spacer>
					<Spacer>
						<BorderBoxControl
							label={__('Icon Border', 'chat-help')}
							value={buttonIconBorder}
							onChange={(newIconBorder) =>
								setAttributes({
									buttonIconBorder: newIconBorder,
								})
							}
							enableAlpha
							enableStyle
							shouldSanitizeBorder
							withSlider
							min={0}
							max={100}
						/>
					</Spacer>
					<Spacer>
						<RangeControl
							label={__('Icon Border Radius', 'chat-help')}
							value={icon_borderRadius}
							onChange={(borderRadius) => {
								setAttributes({
									icon_borderRadius: borderRadius,
								});
							}}
							min={5}
							max={100}
						/>
					</Spacer>
					<Spacer>
						<PanelColorSettings
							title={__('Background Colors', 'chat-help')}
							colorSettings={[
								{
									label: __('Normal Background', 'chat-help'),
									value: bgColor,
									onChange: (color) =>
										setAttributes({ bgColor: color }),
								},
								{
									label: __('Hover Background', 'chat-help'),
									value: bgHoverColor,
									onChange: (color) =>
										setAttributes({ bgHoverColor: color }),
								},
							]}
						/>
					</Spacer>
					<Spacer>
						<PanelColorSettings
							title={__('Text Colors', 'chat-help')}
							colorSettings={[
								{
									label: __('Normal Color', 'chat-help'),
									value: textColor,
									onChange: (color) =>
										setAttributes({ textColor: color }),
								},
								{
									label: __('Hover Color', 'chat-help'),
									value: textHoverColor,
									onChange: (color) =>
										setAttributes({
											textHoverColor: color,
										}),
								},
							]}
						/>
					</Spacer>
				</PanelBody>
			</InspectorControls>
			{buttonType === 'basic-button' && (
				<InspectorControls>
					<PanelBody
						title={__('Icon', 'chat-help')}
						initialOpen={false}
					>
						<ToggleControl
							label={__('Add Icon', 'chat-help')}
							checked={iconTarget}
							onChange={onIconTarget}
						/>
						{iconTarget && (
							<>
								<Spacer>
									<PanelColorSettings
										title={__('Icon Color', 'chat-help')}
										colorSettings={[
											{
												label: __(
													'Normal Color',
													'chat-help'
												),
												value: iconColor,
												onChange: (color) =>
													setAttributes({
														iconColor: color,
													}),
											},
											{
												label: __(
													'Hover Color',
													'chat-help'
												),
												value: iconHoverColor,
												onChange: (color) =>
													setAttributes({
														iconHoverColor: color,
													}),
											},
										]}
									/>
								</Spacer>
								<ToggleControl
									label={__('Icon Background', 'chat-help')}
									checked={iconBackground}
									onChange={onIconBackground}
								/>
								{iconBackground && (
									<Spacer>
										<PanelColorSettings
											title={__(
												'Icon Background Color',
												'chat-help'
											)}
											colorSettings={[
												{
													label: __(
														'Normal Color',
														'chat-help'
													),
													value: iconBgColor,
													onChange: (color) =>
														setAttributes({
															iconBgColor: color,
														}),
												},
												{
													label: __(
														'Hover Color',
														'chat-help'
													),
													value: iconBgHoverColor,
													onChange: (color) =>
														setAttributes({
															iconBgHoverColor:
																color,
														}),
												},
											]}
										/>
									</Spacer>
								)}
							</>
						)}
					</PanelBody>
				</InspectorControls>
			)}
			<BlockControls>
				<AlignmentToolbar
					value={textAlignment}
					onChange={onChangeAlignment}
				/>
			</BlockControls>
			{buttonType === 'basic-button' ? (
				<div className={`button-wrapper whelp-editor ${textClasses}`}>
					<a
						{...useBlockProps({
							className: `${basicBtn} ${visibility}`,
						})}
						style={{
							'--wHelp-padding': `${buttonPadding.top} ${buttonPadding.right} ${buttonPadding.bottom} ${buttonPadding.left}`,
							'--wHelp-btn-scale': `${buttonSize}`,
							'--wHelp-border-radius': `${borderRadius}px`,
							'--wHelp-border': `${buttonBorder?.width} ${buttonBorder?.style} ${buttonBorder?.color}`,
							'--wHelp-icon-border': `${buttonIconBorder?.width} ${buttonIconBorder?.style} ${buttonIconBorder?.color}`,
							'--wHelp-icon-border-radius': `${icon_borderRadius}px`,
							'--wHelp-background': `${bgColor}`,
							'--wHelp-hover-background': `${bgHoverColor}`,
							'--wHelp-text-color': `${textColor}`,
							'--wHelp-text-hover-color': `${textHoverColor}`,
							'--wHelp-icon-normal-color': `${iconColor}`,
							'--wHelp-icon-hover-color': `${iconHoverColor}`,
							'--wHelp-icon-normal-bg-color': `${iconBgColor}`,
							'--wHelp-icon-hover-bg-color': `${iconBgHoverColor}`,
						}}
					>
						{iconTarget && (
							<div
								className={`bubble__icon ${iconBackground === true ? 'icon_bg' : ''}`}
							>
								<span className="dashicons dashicons-whatsapp"></span>
							</div>
						)}
						<RichText
							onChange={onChangeText}
							value={text}
							placeholder={__('How can I help you?', 'chat-help')}
							tagName="span"
							allowedFormats={[]}
						/>
					</a>
				</div>
			) : (
				<div className={`button-wrapper whelp-editor ${textClasses}`}>
					<div
						{...useBlockProps({
							className: `avatar-active ${classes} ${visibility}`,
						})}
						style={{
							'--wHelp-padding': `${buttonPadding.top} ${buttonPadding.right} ${buttonPadding.bottom} ${buttonPadding.left}`,
							'--wHelp-btn-scale': `${buttonSize}`,
							'--wHelp-border-radius': `${borderRadius}px`,
							'--wHelp-border': `${buttonBorder?.width} ${buttonBorder?.style} ${buttonBorder?.color}`,
							'--wHelp-icon-border': `${buttonIconBorder?.width} ${buttonIconBorder?.style} ${buttonIconBorder?.color}`,
							'--wHelp-icon-border-radius': `${icon_borderRadius}px`,
							'--wHelp-background': `${bgColor}`,
							'--wHelp-hover-background': `${bgHoverColor}`,
							'--wHelp-text-color': `${textColor}`,
							'--wHelp-text-hover-color': `${textHoverColor}`,
						}}
						data-availability={`{ "monday":"${mondayStart}-${mondayEnd}", "tuesday":"${tuesdayStart}-${tuesdayEnd}", "wednesday":"${wednesdayStart}-${wednesdayEnd}", "thursday":"${thursdayStart}-${thursdayEnd}", "friday":"${fridayStart}-${fridayEnd}", "saturday":"${saturdayStart}-${saturdayEnd}", "sunday":"${sundayStart}-${sundayEnd}" }`}
						data-timezone={timeZone}
					>
						<img
							src={imageUrl ? imageUrl : agentImage}
							alt="agent"
						/>
						<div className="info-wrapper">
							<RichText
								onChange={advancedBtnInfo}
								value={info}
								placeholder={__(
									'Robert / Sales Support',
									'chat-help'
								)}
								tagName="div"
								allowedFormats={[]}
								className="info"
							/>
							<RichText
								onChange={advancedBtnTitle}
								value={title}
								placeholder={__(
									'How can I help you?',
									'chat-help'
								)}
								tagName="div"
								allowedFormats={[]}
								className="wHelp_title"
							/>
							<RichText
								onChange={advancedBtnOnlineBadge}
								value={online}
								placeholder={__('I am online', 'chat-help')}
								tagName="div"
								allowedFormats={[]}
								className="online"
							/>
							<RichText
								onChange={advancedBtnOnlineBadge}
								value={offline}
								placeholder={__(
									"I'm not available",
									'chat-help'
								)}
								tagName="div"
								allowedFormats={[]}
								className="offline"
							/>
						</div>
					</div>
				</div>
			)}
		</>
	);
}

import { RichText, useBlockProps } from '@wordpress/block-editor';
import classnames from 'classnames';
import './style.scss';
const agentImage = require('./images/user.jpg');

/**
 * wa.me only accepts digits in the phone segment, and the prefilled message has
 * to be URL-encoded or characters like "#" and "&" truncate it.
 *
 * @param {string} type    'number' or 'group'.
 * @param {string} number  Raw phone number from the block attributes.
 * @param {string} group   Group invite URL.
 * @param {string} message Prefilled message.
 * @return {string} The chat URL.
 */
function buildWhatsAppUrl( type, number, group, message ) {
	if ( type !== 'number' ) {
		return `${ group || '' }`;
	}

	const digits = String( number || '' ).replace( /\D+/g, '' );
	const text = message
		? `?text=${ encodeURIComponent( message ) }`
		: '';

	return `https://wa.me/${ digits }${ text }`;
}

export default function save({ attributes }) {
	const {
		buttonSize,
		buttonType,
		text,
		info,
		title,
		online,
		offline,
		textAlignment,
		buttonLinkTarget,
		visibility,
		iconTarget,
		iconBackground,
		imageUrl,
		whatsappType,
		numberInput,
		groupInput,
		prefilledMessageInput,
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
		buttonIconBorder,
		icon_borderRadius,
		buttonPadding,
		buttonBorder,
		bgColor,
		bgHoverColor,
		textColor,
		textHoverColor,
		iconColor,
		iconHoverColor,
		iconBgColor,
		iconBgHoverColor,
	} = attributes;
	const textClasses = classnames(`wHelpButtons-align-${textAlignment}`);
	const basicBtn = classnames(`chat_help_analytics wHelpButtons wHelp_button block_btn`);
	const classes = classnames(
		`wHelpButtons wHelp_button wHelp_button_advance block_btn`
	);

	return (
		<>
			{buttonType === 'basic-button' ? (
				<div className={`button-wrapper ${textClasses}`}>
					<a
						{...useBlockProps.save({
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
						data-availability={`{ "monday":"${mondayStart}-${mondayEnd}", "tuesday":"${tuesdayStart}-${tuesdayEnd}", "wednesday":"${wednesdayStart}-${wednesdayEnd}", "thursday":"${thursdayStart}-${thursdayEnd}", "friday":"${fridayStart}-${fridayEnd}", "saturday":"${saturdayStart}-${saturdayEnd}", "sunday":"${sundayStart}-${sundayEnd}" }`}
						data-timezone={timeZone}
						{...(whatsappType === 'number'
							? { 'data-number': numberInput }
							: { 'data-group': groupInput })}
						href={buildWhatsAppUrl(
							whatsappType,
							numberInput,
							groupInput,
							prefilledMessageInput
						)}
						rel="noopener noreferrer"
						target={buttonLinkTarget ? '_blank' : '_self'}
					>
						{iconTarget && (
							<div
								className={`bubble__icon ${iconBackground === true ? 'icon_bg' : ''}`}
							>
								<span className="dashicons dashicons-whatsapp"></span>
							</div>
						)}
						<RichText.Content tagName="span" value={text} />
					</a>
				</div>
			) : (
				<div className={`button-wrapper ${textClasses}`}>
					<div
						{...useBlockProps.save({
							className: `${classes} ${visibility}`,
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
						{...(whatsappType === 'number'
							? { 'data-number': numberInput }
							: { 'data-group': groupInput })}
					>
						<img
							src={imageUrl ? imageUrl : agentImage}
							alt="agent"
						/>
						<div className="info-wrapper">
							<RichText.Content
								value={info}
								tagName="div"
								className="info"
							/>
							<RichText.Content
								value={title}
								tagName="div"
								className="wHelp_title"
							/>
							<RichText.Content
								value={online}
								tagName="div"
								className="online"
							/>
							<RichText.Content
								value={offline}
								tagName="div"
								className="offline"
							/>
						</div>
						<a
							href={buildWhatsAppUrl(
								whatsappType,
								numberInput,
								groupInput,
								prefilledMessageInput
							)}
							rel="noopener noreferrer"
							target={buttonLinkTarget ? '_blank' : '_self'}
						></a>
					</div>
				</div>
			)}
		</>
	);
}

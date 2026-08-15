<?php
/**
 * Plugin Name: Jewelry CRM Connector
 * Description: Povezuje WooCommerce sa Zlatarnica CRM — šalje webhookove za narudžbe/proizvode/kupce i prima ažuriranja cijena natrag.
 * Version: 0.1.0
 */

if (!defined('ABSPATH')) exit;

define('JCRM_API_KEY_OPTION', 'jcrm_api_key');
define('JCRM_CRM_URL_OPTION', 'jcrm_crm_base_url');

/**
 * Settings page — CRM base URL + shared API key (must match WP_CRM_API_KEY
 * in the CRM's .env).
 */
add_action('admin_menu', function () {
    add_options_page(
        'Jewelry CRM Connector',
        'Jewelry CRM',
        'manage_options',
        'jewelry-crm-connector',
        'jcrm_render_settings_page'
    );
});

function jcrm_render_settings_page() {
    if (isset($_POST['jcrm_save'])) {
        check_admin_referer('jcrm_settings');
        update_option(JCRM_CRM_URL_OPTION, esc_url_raw($_POST['jcrm_crm_url']));
        update_option(JCRM_API_KEY_OPTION, sanitize_text_field($_POST['jcrm_api_key']));
        echo '<div class="updated"><p>Spremljeno.</p></div>';
    }
    $crmUrl = esc_attr(get_option(JCRM_CRM_URL_OPTION, ''));
    $apiKey = esc_attr(get_option(JCRM_API_KEY_OPTION, ''));
    ?>
    <div class="wrap">
        <h1>Jewelry CRM Connector</h1>
        <form method="post">
            <?php wp_nonce_field('jcrm_settings'); ?>
            <table class="form-table">
                <tr>
                    <th><label for="jcrm_crm_url">CRM URL</label></th>
                    <td><input type="url" id="jcrm_crm_url" name="jcrm_crm_url" value="<?php echo $crmUrl; ?>" class="regular-text" placeholder="https://crm.yourshop.hr" /></td>
                </tr>
                <tr>
                    <th><label for="jcrm_api_key">API ključ</label></th>
                    <td><input type="text" id="jcrm_api_key" name="jcrm_api_key" value="<?php echo $apiKey; ?>" class="regular-text" /></td>
                </tr>
            </table>
            <?php submit_button('Spremi', 'primary', 'jcrm_save'); ?>
        </form>
    </div>
    <?php
}

/**
 * Outbound: push order/product/customer events to the CRM.
 */
function jcrm_notify($event, $payload) {
    $crmUrl = get_option(JCRM_CRM_URL_OPTION);
    $apiKey = get_option(JCRM_API_KEY_OPTION);
    if (!$crmUrl || !$apiKey) return;

    wp_remote_post(trailingslashit($crmUrl) . 'api/webhooks/wordpress', [
        'timeout' => 8,
        'blocking' => false, // fire-and-forget, don't slow down the WP request
        'headers' => [
            'Content-Type' => 'application/json',
            'Authorization' => 'Bearer ' . $apiKey,
        ],
        'body' => wp_json_encode(['event' => $event, 'data' => $payload]),
    ]);
}

add_action('woocommerce_order_status_changed', function ($order_id, $from, $to, $order) {
    $stavke = [];
    foreach ($order->get_items() as $item) {
        $stavke[] = [
            'product_id' => $item->get_product_id(),
            'name' => $item->get_name(),
            'quantity' => $item->get_quantity(),
        ];
    }
    jcrm_notify('order_status_changed', [
        'order_id' => $order_id,
        'status' => $to,
        'total' => $order->get_total(),
        'customer_email' => $order->get_billing_email(),
        'customer_name' => $order->get_billing_first_name() . ' ' . $order->get_billing_last_name(),
        'line_items' => $stavke,
    ]);
}, 10, 4);

add_action('woocommerce_update_product', function ($product_id) {
    $product = wc_get_product($product_id);
    if (!$product) return;
    jcrm_notify('product_updated', [
        'product_id' => $product_id,
        'sku' => $product->get_sku(),
        'price' => $product->get_price(),
        'stock' => $product->get_stock_quantity(),
    ]);
});

add_action('woocommerce_created_customer', function ($customer_id) {
    $customer = new WC_Customer($customer_id);
    jcrm_notify('customer_created', [
        'customer_id' => $customer_id,
        'email' => $customer->get_email(),
        'name' => $customer->get_first_name() . ' ' . $customer->get_last_name(),
    ]);
});

/**
 * Contact form capture — Upiti (Leads). Supports Contact Form 7 and
 * WPForms out of the box; add another hook here if a different plugin
 * is used on the site.
 */
if (defined('WPCF7_VERSION')) {
    add_action('wpcf7_mail_sent', function ($contact_form) {
        $submission = WPCF7_Submission::get_instance();
        if (!$submission) return;
        $data = $submission->get_posted_data();
        jcrm_notify('contact_form_submitted', [
            'name' => $data['your-name'] ?? ($data['name'] ?? ''),
            'email' => $data['your-email'] ?? ($data['email'] ?? ''),
            'phone' => $data['tel'] ?? ($data['phone'] ?? ''),
            'message' => $data['your-message'] ?? ($data['message'] ?? ''),
        ]);
    });
}

if (function_exists('wpforms')) {
    add_action('wpforms_process_complete', function ($fields) {
        $get = function ($needle) use ($fields) {
            foreach ($fields as $field) {
                if (stripos($field['name'] ?? '', $needle) !== false) {
                    return $field['value'];
                }
            }
            return '';
        };
        jcrm_notify('contact_form_submitted', [
            'name' => $get('name'),
            'email' => $get('email'),
            'phone' => $get('phone'),
            'message' => $get('message'),
        ]);
    }, 10, 1);
}

/**
 * Inbound: REST endpoint the CRM calls to push a repriced product back
 * into WooCommerce (e.g. after a gold-price-driven repricing pass).
 */
add_action('rest_api_init', function () {
    register_rest_route('jewelry-crm/v1', '/update-price', [
        'methods' => 'POST',
        'permission_callback' => 'jcrm_verify_request',
        'callback' => function (WP_REST_Request $req) {
            $product_id = intval($req->get_param('product_id'));
            $price = $req->get_param('price');
            $product = wc_get_product($product_id);
            if (!$product) {
                return new WP_Error('not_found', 'Proizvod nije pronađen', ['status' => 404]);
            }
            $product->set_regular_price($price);
            $product->save();
            return ['ok' => true, 'product_id' => $product_id, 'price' => $price];
        },
    ]);

    // Health check — used by the CRM's Settings page to confirm the
    // connection actually works, not just that fields are filled in.
    register_rest_route('jewelry-crm/v1', '/status', [
        'methods' => 'GET',
        'permission_callback' => 'jcrm_verify_request',
        'callback' => function () {
            return [
                'ok' => true,
                'site' => get_bloginfo('name'),
                'woocommerce' => class_exists('WooCommerce'),
                'plugin_version' => '0.1.0',
            ];
        },
    ]);
});

function jcrm_verify_request(WP_REST_Request $req) {
    $auth = $req->get_header('authorization');
    $expected = 'Bearer ' . get_option(JCRM_API_KEY_OPTION);
    return $auth === $expected;
}

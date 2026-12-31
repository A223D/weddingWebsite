<?php
// Copy to api/config.php on the host. Use the absolute home path from cPanel.
$file = '/home/CPANEL_USERNAME/wedding-private/config.php';
if (!is_file($file)) {
    http_response_code(500);
    exit('Private RSVP configuration unavailable.');
}
return require $file;

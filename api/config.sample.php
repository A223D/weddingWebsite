<?php
// Copy to api/config.php (which is git-ignored) and fill in.
// Generate the hash with:  php -r 'echo password_hash("your-password", PASSWORD_DEFAULT), "\n";'
return [
    'admin_password_hash' => '',
    // Any long random string; used to hash visitor IPs for rate limiting.
    'secret' => 'change-me',
];

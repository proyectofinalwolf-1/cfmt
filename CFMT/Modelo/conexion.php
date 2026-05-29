<?php
// SessionManager.php - Gestor de sesiones avanzado
class SessionManager {
    private static $instance = null;
    private $sessionTimeout = 1800; // 30 minutos
    private $dbConnection;
    
    private function __construct() {
        $this->initSecureSession();
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    private function initSecureSession() {
        ini_set('session.cookie_httponly', 1);
        ini_set('session.use_only_cookies', 1);
        ini_set('session.cookie_secure', 0);
        ini_set('session.cookie_samesite', 'Strict');
        ini_set('session.gc_maxlifetime', $this->sessionTimeout);
        
        session_name('MOTO_SECURE_SESSION');
        
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
    }
    
    public function set($key, $value) {
        $_SESSION[$key] = $value;
    }
    
    public function get($key, $default = null) {
        return $_SESSION[$key] ?? $default;
    }
    
    public function remove($key) {
        unset($_SESSION[$key]);
    }
    
    public function destroy() {
        $_SESSION = [];
        
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params["path"], $params["domain"],
                $params["secure"], $params["httponly"]
            );
        }
        
        session_destroy();
    }
    
    public function regenerate() {
        session_regenerate_id(true);
        return true;
    }
    
    public function isExpired() {
        $lastActivity = $this->get('last_activity');
        if ($lastActivity && (time() - $lastActivity) > $this->sessionTimeout) {
            $this->destroy();
            return true;
        }
        $this->set('last_activity', time());
        return false;
    }
}
?>
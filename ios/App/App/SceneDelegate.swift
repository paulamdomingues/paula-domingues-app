import UIKit

/**
 * 30/11/2026: adicionado pra resolver o crash "Application failed to
 * launch: UIScene life cycle is required for apps built with this SDK"
 * (visto no console do Appetize e também no celular real via TestFlight).
 * Builds feitos com Xcode/SDK mais novo (ver `codemagic.yaml`,
 * `xcode: latest`) passaram a EXIGIR esse arquivo pra abrir — antes era só
 * aviso no log, virou falha de verdade.
 *
 * Esse app não usa múltiplas janelas/cenas (ver `UIApplicationSceneManifest`
 * no Info.plist, `UIApplicationSupportsMultipleScenes = false`) — isso aqui
 * só recria a MESMA tela inicial que o `AppDelegate` fazia sozinho antes
 * (via `Main.storyboard`), agora dentro do ciclo de vida de Scene que a
 * Apple exige.
 */
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let storyboard = UIStoryboard(name: "Main", bundle: nil)
        let window = UIWindow(windowScene: windowScene)
        window.rootViewController = storyboard.instantiateInitialViewController()
        self.window = window
        window.makeKeyAndVisible()
    }

    func sceneDidDisconnect(_ scene: UIScene) {}
    func sceneDidBecomeActive(_ scene: UIScene) {}
    func sceneWillResignActive(_ scene: UIScene) {}
    func sceneWillEnterForeground(_ scene: UIScene) {}
    func sceneDidEnterBackground(_ scene: UIScene) {}
}

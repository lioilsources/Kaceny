import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:ol1n_pass/ol1n_pass.dart';

import '../l10n/l10n.dart';
import 'skin_store.dart';

/// Ol1n Pass in Kačeny: unlocks every duck pack next to the game's own
/// purchases. Builds without the RevenueCat keys have no Pass at all: no SDK
/// start, no button. The Firebase tester APK is built without them, since
/// Play Billing only works for installs from Play.
class PassAccess {
  PassAccess._();

  static const _iosKey = String.fromEnvironment('RC_IOS_KEY');
  static const _androidKey = String.fromEnvironment('RC_ANDROID_KEY');
  static const _keychainGroup = String.fromEnvironment('PASS_KEYCHAIN_GROUP');

  static bool get available =>
      !kIsWeb &&
      !SkinStore.testerUnlock &&
      switch (defaultTargetPlatform) {
        TargetPlatform.iOS => _iosKey.isNotEmpty,
        TargetPlatform.android => _androidKey.isNotEmpty,
        _ => false,
      };

  /// Starts the Pass SDK. Not awaited by main(): the packs follow
  /// [PassService.hasPass] whenever it arrives.
  static Future<void> init() async {
    if (!available) return;
    await PassService.instance.init(
      const PassConfig(
        appSlug: 'kaceny',
        revenueCatApiKeyIos: _iosKey,
        revenueCatApiKeyAndroid: _androidKey,
        iosKeychainAccessGroup: _keychainGroup,
      ),
    );
  }

  /// Wires the Pass into [store] when this build has one.
  static void attach(SkinStore store) {
    if (!available) return;
    final pass = PassService.instance;
    store.attachPass(pass.hasPass, restore: pass.restore);
  }

  static Future<void> showPaywall(BuildContext context, SkinStore store) => showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final price = store.priceFor(SkinStore.allPacks);
        return PassPaywall(
          appUnlock: price == null || store.ownsEverything
              ? null
              : PassAppUnlock(
                  title: context.l10n.skinsAllTitle,
                  price: price,
                  onBuy: () async {
                    await store.buy(SkinStore.allPacks, from: 'bundle');
                  },
                ),
          // Yearly is not sold, and link codes need pass-api.
          showYearly: false,
          showLinkCode: false,
        );
      },
    ),
  );
}

/// Opens the Pass paywall; nothing when the build has no Pass.
class PassButton extends StatelessWidget {
  const PassButton({super.key, required this.store});

  final SkinStore store;

  @override
  Widget build(BuildContext context) {
    if (!PassAccess.available) return const SizedBox.shrink();
    return TextButton(
      onPressed: () => PassAccess.showPaywall(context, store),
      child: const Text('OL1N PASS', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 2)),
    );
  }
}

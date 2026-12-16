// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';

import 'auth/auth_client.dart';
import 'users/users_client.dart';
import 'admin_auth/admin_auth_client.dart';
import 'privacy/privacy_client.dart';
import 'admin_security/admin_security_client.dart';
import 'admin/admin_client.dart';
import 'admin_operations/admin_operations_client.dart';
import 'admin_platform/admin_platform_client.dart';
import 'media/media_client.dart';
import 'notifications/notifications_client.dart';
import 'public/public_client.dart';
import 'creative_cv/creative_cv_client.dart';
import 'opportunities/opportunities_client.dart';
import 'admin_opportunities/admin_opportunities_client.dart';
import 'provider_opportunities/provider_opportunities_client.dart';
import 'community/community_client.dart';
import 'taxonomy/taxonomy_client.dart';
import 'locations/locations_client.dart';
import 'onboarding/onboarding_client.dart';
import 'admin_taxonomy/admin_taxonomy_client.dart';
import 'profile/profile_client.dart';
import 'portfolio/portfolio_client.dart';
import 'admin_portfolio/admin_portfolio_client.dart';
import 'articles/articles_client.dart';
import 'admin_content/admin_content_client.dart';
import 'discover/discover_client.dart';
import 'marketplace/marketplace_client.dart';
import 'admin_marketplace/admin_marketplace_client.dart';
import 'learning/learning_client.dart';
import 'admin_learning/admin_learning_client.dart';
import 'creative_economy/creative_economy_client.dart';
import 'admin_creative_economy/admin_creative_economy_client.dart';
import 'community_safety/community_safety_client.dart';
import 'admin_community/admin_community_client.dart';
import 'mentorship/mentorship_client.dart';
import 'mentor_tools/mentor_tools_client.dart';
import 'admin_mentorship/admin_mentorship_client.dart';
import 'mentorship_bookings/mentorship_bookings_client.dart';
import 'saved/saved_client.dart';
import 'activity/activity_client.dart';
import 'account/account_client.dart';
import 'verification/verification_client.dart';
import 'admin_verification/admin_verification_client.dart';
import 'help/help_client.dart';
import 'admin_help/admin_help_client.dart';
import 'admin_notifications/admin_notifications_client.dart';
import 'payments/payments_client.dart';
import 'admin_payments/admin_payments_client.dart';
import 'admin_finance/admin_finance_client.dart';
import 'membership/membership_client.dart';
import 'admin_memberships/admin_memberships_client.dart';
import 'ai/ai_client.dart';
import 'admin_ai/admin_ai_client.dart';
import 'ai_features/ai_features_client.dart';

/// Atarah API `v1.0`.
///
/// Atarah — Create · Connect · Grow. Versioned REST API (Luxaion Creatives).
class AtarahApiClient {
  AtarahApiClient(
    Dio dio, {
    String? baseUrl,
  })  : _dio = dio,
        _baseUrl = baseUrl;

  final Dio _dio;
  final String? _baseUrl;

  static String get version => '1.0';

  AuthClient? _auth;
  UsersClient? _users;
  AdminAuthClient? _adminAuth;
  PrivacyClient? _privacy;
  AdminSecurityClient? _adminSecurity;
  AdminClient? _admin;
  AdminOperationsClient? _adminOperations;
  AdminPlatformClient? _adminPlatform;
  MediaClient? _media;
  NotificationsClient? _notifications;
  PublicClient? _public;
  CreativeCvClient? _creativeCv;
  OpportunitiesClient? _opportunities;
  AdminOpportunitiesClient? _adminOpportunities;
  ProviderOpportunitiesClient? _providerOpportunities;
  CommunityClient? _community;
  TaxonomyClient? _taxonomy;
  LocationsClient? _locations;
  OnboardingClient? _onboarding;
  AdminTaxonomyClient? _adminTaxonomy;
  ProfileClient? _profile;
  PortfolioClient? _portfolio;
  AdminPortfolioClient? _adminPortfolio;
  ArticlesClient? _articles;
  AdminContentClient? _adminContent;
  DiscoverClient? _discover;
  MarketplaceClient? _marketplace;
  AdminMarketplaceClient? _adminMarketplace;
  LearningClient? _learning;
  AdminLearningClient? _adminLearning;
  CreativeEconomyClient? _creativeEconomy;
  AdminCreativeEconomyClient? _adminCreativeEconomy;
  CommunitySafetyClient? _communitySafety;
  AdminCommunityClient? _adminCommunity;
  MentorshipClient? _mentorship;
  MentorToolsClient? _mentorTools;
  AdminMentorshipClient? _adminMentorship;
  MentorshipBookingsClient? _mentorshipBookings;
  SavedClient? _saved;
  ActivityClient? _activity;
  AccountClient? _account;
  VerificationClient? _verification;
  AdminVerificationClient? _adminVerification;
  HelpClient? _help;
  AdminHelpClient? _adminHelp;
  AdminNotificationsClient? _adminNotifications;
  PaymentsClient? _payments;
  AdminPaymentsClient? _adminPayments;
  AdminFinanceClient? _adminFinance;
  MembershipClient? _membership;
  AdminMembershipsClient? _adminMemberships;
  AiClient? _ai;
  AdminAiClient? _adminAi;
  AiFeaturesClient? _aiFeatures;

  AuthClient get auth => _auth ??= AuthClient(_dio, baseUrl: _baseUrl);

  UsersClient get users => _users ??= UsersClient(_dio, baseUrl: _baseUrl);

  AdminAuthClient get adminAuth => _adminAuth ??= AdminAuthClient(_dio, baseUrl: _baseUrl);

  PrivacyClient get privacy => _privacy ??= PrivacyClient(_dio, baseUrl: _baseUrl);

  AdminSecurityClient get adminSecurity => _adminSecurity ??= AdminSecurityClient(_dio, baseUrl: _baseUrl);

  AdminClient get admin => _admin ??= AdminClient(_dio, baseUrl: _baseUrl);

  AdminOperationsClient get adminOperations => _adminOperations ??= AdminOperationsClient(_dio, baseUrl: _baseUrl);

  AdminPlatformClient get adminPlatform => _adminPlatform ??= AdminPlatformClient(_dio, baseUrl: _baseUrl);

  MediaClient get media => _media ??= MediaClient(_dio, baseUrl: _baseUrl);

  NotificationsClient get notifications => _notifications ??= NotificationsClient(_dio, baseUrl: _baseUrl);

  PublicClient get public => _public ??= PublicClient(_dio, baseUrl: _baseUrl);

  CreativeCvClient get creativeCv => _creativeCv ??= CreativeCvClient(_dio, baseUrl: _baseUrl);

  OpportunitiesClient get opportunities => _opportunities ??= OpportunitiesClient(_dio, baseUrl: _baseUrl);

  AdminOpportunitiesClient get adminOpportunities => _adminOpportunities ??= AdminOpportunitiesClient(_dio, baseUrl: _baseUrl);

  ProviderOpportunitiesClient get providerOpportunities => _providerOpportunities ??= ProviderOpportunitiesClient(_dio, baseUrl: _baseUrl);

  CommunityClient get community => _community ??= CommunityClient(_dio, baseUrl: _baseUrl);

  TaxonomyClient get taxonomy => _taxonomy ??= TaxonomyClient(_dio, baseUrl: _baseUrl);

  LocationsClient get locations => _locations ??= LocationsClient(_dio, baseUrl: _baseUrl);

  OnboardingClient get onboarding => _onboarding ??= OnboardingClient(_dio, baseUrl: _baseUrl);

  AdminTaxonomyClient get adminTaxonomy => _adminTaxonomy ??= AdminTaxonomyClient(_dio, baseUrl: _baseUrl);

  ProfileClient get profile => _profile ??= ProfileClient(_dio, baseUrl: _baseUrl);

  PortfolioClient get portfolio => _portfolio ??= PortfolioClient(_dio, baseUrl: _baseUrl);

  AdminPortfolioClient get adminPortfolio => _adminPortfolio ??= AdminPortfolioClient(_dio, baseUrl: _baseUrl);

  ArticlesClient get articles => _articles ??= ArticlesClient(_dio, baseUrl: _baseUrl);

  AdminContentClient get adminContent => _adminContent ??= AdminContentClient(_dio, baseUrl: _baseUrl);

  DiscoverClient get discover => _discover ??= DiscoverClient(_dio, baseUrl: _baseUrl);

  MarketplaceClient get marketplace => _marketplace ??= MarketplaceClient(_dio, baseUrl: _baseUrl);

  AdminMarketplaceClient get adminMarketplace => _adminMarketplace ??= AdminMarketplaceClient(_dio, baseUrl: _baseUrl);

  LearningClient get learning => _learning ??= LearningClient(_dio, baseUrl: _baseUrl);

  AdminLearningClient get adminLearning => _adminLearning ??= AdminLearningClient(_dio, baseUrl: _baseUrl);

  CreativeEconomyClient get creativeEconomy => _creativeEconomy ??= CreativeEconomyClient(_dio, baseUrl: _baseUrl);

  AdminCreativeEconomyClient get adminCreativeEconomy => _adminCreativeEconomy ??= AdminCreativeEconomyClient(_dio, baseUrl: _baseUrl);

  CommunitySafetyClient get communitySafety => _communitySafety ??= CommunitySafetyClient(_dio, baseUrl: _baseUrl);

  AdminCommunityClient get adminCommunity => _adminCommunity ??= AdminCommunityClient(_dio, baseUrl: _baseUrl);

  MentorshipClient get mentorship => _mentorship ??= MentorshipClient(_dio, baseUrl: _baseUrl);

  MentorToolsClient get mentorTools => _mentorTools ??= MentorToolsClient(_dio, baseUrl: _baseUrl);

  AdminMentorshipClient get adminMentorship => _adminMentorship ??= AdminMentorshipClient(_dio, baseUrl: _baseUrl);

  MentorshipBookingsClient get mentorshipBookings => _mentorshipBookings ??= MentorshipBookingsClient(_dio, baseUrl: _baseUrl);

  SavedClient get saved => _saved ??= SavedClient(_dio, baseUrl: _baseUrl);

  ActivityClient get activity => _activity ??= ActivityClient(_dio, baseUrl: _baseUrl);

  AccountClient get account => _account ??= AccountClient(_dio, baseUrl: _baseUrl);

  VerificationClient get verification => _verification ??= VerificationClient(_dio, baseUrl: _baseUrl);

  AdminVerificationClient get adminVerification => _adminVerification ??= AdminVerificationClient(_dio, baseUrl: _baseUrl);

  HelpClient get help => _help ??= HelpClient(_dio, baseUrl: _baseUrl);

  AdminHelpClient get adminHelp => _adminHelp ??= AdminHelpClient(_dio, baseUrl: _baseUrl);

  AdminNotificationsClient get adminNotifications => _adminNotifications ??= AdminNotificationsClient(_dio, baseUrl: _baseUrl);

  PaymentsClient get payments => _payments ??= PaymentsClient(_dio, baseUrl: _baseUrl);

  AdminPaymentsClient get adminPayments => _adminPayments ??= AdminPaymentsClient(_dio, baseUrl: _baseUrl);

  AdminFinanceClient get adminFinance => _adminFinance ??= AdminFinanceClient(_dio, baseUrl: _baseUrl);

  MembershipClient get membership => _membership ??= MembershipClient(_dio, baseUrl: _baseUrl);

  AdminMembershipsClient get adminMemberships => _adminMemberships ??= AdminMembershipsClient(_dio, baseUrl: _baseUrl);

  AiClient get ai => _ai ??= AiClient(_dio, baseUrl: _baseUrl);

  AdminAiClient get adminAi => _adminAi ??= AdminAiClient(_dio, baseUrl: _baseUrl);

  AiFeaturesClient get aiFeatures => _aiFeatures ??= AiFeaturesClient(_dio, baseUrl: _baseUrl);
}

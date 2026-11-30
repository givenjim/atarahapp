// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_scholarship_withdraw_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeScholarshipWithdrawResponse
_$PostApiV1MeScholarshipWithdrawResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1MeScholarshipWithdrawResponse(
      data: ScholarshipApplicationDto.fromJson(
        json['data'] as Map<String, dynamic>,
      ),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1MeScholarshipWithdrawResponseToJson(
  PostApiV1MeScholarshipWithdrawResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};

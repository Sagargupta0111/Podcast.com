import {asyncHandler} from "../utils/asyncHandler.js";
import {apiError} from "../utils/apiError.js";
import {user} from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import { subscription } from "../models/subscription.models.js";
import mongoose from "mongoose";

const generateAccessAndRefereshTokens = async(userId) => {
  try{
const User = await user.findById(userId)
const accessToken = User.generateAccessToken()
const refreshToken = User.generateRefreshToken();

          User.refreshToken = refreshToken
        await  User.save({validateBeforeSave: false})

        return{accessToken,  refreshToken}

  }catch(error){

throw new apiError(500,"Something went wrong while generating referesh and access token")
  }

}

const registerUser = asyncHandler(async (req ,res) => {
    // get user details from frontend
    // validation- not empty
    //check if user already exists: username, email
    // check for images , check for avatar
    // upload them to cloudinary
    // create user object - create entry in db 
    // remove password and refresh token field from response
    // check for user creation
    // return response

    const {fullname,email,username,password}= req.body
    // console.log("email",email);


    if([
      fullname,email,username,password
    ].some((field) => field?.trim() === "")){
        throw new apiError(400,"All fields are required");
    }

    const exitedUser = await user.findOne({
      $or:[{ username },{ email }]
    })

    if(exitedUser){
      throw new apiError(409,"User with email or username already exists");
    }
    
    const avatarLocalPath = req.files?.avatar[0]?.path;
    // const coverImageLocalPath = req.files?.coverImage[0]?.path;

    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0 ){
    coverImageLocalPath = req.files.coverImage[0].path
    }


    if(!avatarLocalPath){
      throw new apiError(400,"Avatar file is required")
    }

   const avatar = await uploadOnCloudinary(avatarLocalPath);
   const coverImage = await uploadOnCloudinary(coverImageLocalPath);

   if(!avatar){
      throw new apiError(400,"Avatar file is required")
   }

     const User = await user.create({
    fullname,
    avatar: avatar.url,
     coverImage: coverImage?.url || "",
     email,
     password,
     username: username.toLowerCase()
   })

  const createdUser = await user.findById(User._id).select("-password -refreshToken")

  if(!createdUser){
      throw new apiError(500,"Something went wrong while registering the user")
  }

  return res.status(201).json(
    new ApiResponse(201, createdUser,"User registered Successfully")
  )
})

const loginUser = asyncHandler(async (req,res) => {
     
   // req body -> data 
   //username or email
   // find the user 
   // passwork check
   //access and referesh token
   // send cookie

   const { email,username,password} = req.body;

   if(!username && !email){
      throw new apiError(400,"username or email is required");

   }

  //  Here is an alternative of above code based on logic discussed in video:
  //  if (!(username || email)){
  //   throw new apiError(400,"username or email is required")
   
  //  }

      const User = await user.findOne({
        $or:[{username},{email}]
       })

       if(!User){
        throw new apiError(404,"User does not exits");
       }

      const isPasswordvalid = await User.isPasswordCorrect(password)

      if(!isPasswordvalid){
        throw new apiError(401,"Invalid user credentials");
       }

     const {accessToken,refreshToken}= await  generateAccessAndRefereshTokens(User._id)

  const loggedInUser = await user.findById(User._id).select("-password -refreshToken")
  
   const options = {
    httpOnly: true,
    secure: true
   }

   return res
   .status(200)
   .cookie("accessToken",accessToken ,options)
   .cookie("refreshToken",refreshToken, options)
   .json(
    new ApiResponse(200,{
       User: loggedInUser, accessToken, refreshToken
    },
  "User logged In Successfully")
   )

})

const logoutUser = asyncHandler(async(req,res) => {
  await user.findByIdAndUpdate(
    req.User._id,
    {
      $unset:{
        refreshToken: 1 // this remove the field from document
      }
    },
    {
      new: true
    }
   )

   const options = {
    httpOnly: true,
    secure: true
   }

return res.status(200)
.clearCookie("accessToken", options)
.clearCookie("refreshToken", options)
.json(new ApiResponse(200, {},"User logged out"))

})

const refreshAccessToken = asyncHandler(async (req, res ) => {
    const incomingRefreshToken =  req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken){
      throw new apiError(401,"unauthorized request")
    }

   try{
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    )
    

   const User = await user.findById(decodedToken?._id)

   if(!User){
    throw new apiError(401,"Invalid refresh token")
   }

   if(incomingRefreshToken !== User?.refreshToken){
    throw new apiError(401, " Refresh token is expired or used");
   }

   const options = {
    httpOnly: true,
    secure: true
   }

   const {accessToken, newRefreshToken} = await generateAccessAndRefereshTokens(User._id)
   .status(200)
   .cookie("accessToken", accessToken, options)
   .cookie("newRefreshToken", newRefreshToken, options)
   .json(
    new ApiResponse(200,
      {accessToken,refreshToken: newRefreshToken},
      "Access token refreshed"
    )
   )
   } catch(error){
       throw new apiError(401, error?.message || "Invalid refresh token")
   }

})

const changeCurrentPassword = asyncHandler(async(req,res) =>{ 
  const {oldPassword, newPassword} = req.body;

  const CurrentUser = await user.findById(req.User?._id)
  const isPasswordCorrect = await CurrentUser.isPasswordCorrect(oldPassword)
  
  if(!isPasswordCorrect) {
    throw new apiError(400, " Invalid old password")
  }

  CurrentUser.password = newPassword
   await CurrentUser.save({validateBeforeSave: false})

   return res.status(200)
   .json(new ApiResponse(200, {}, "Password changed successfully"))
})


const getCurrentUser = asyncHandler(async(req,res) => {
  return res.status(200)
  .json( new ApiResponse(200, req.User,"current user fetched successfully"))
})


const updateAccountDetails = asyncHandler(async(req,res) =>{
  const {fullname, email} = req.body

  if(!fullname || ! email){
     throw new apiError(400, "All fields are required")
  }

 const updatedUser = await user.findByIdAndUpdate(
        req.User?._id,
        {
            $set:{
              fullname,
              email: email
            }
        },
        {new: true}
  ).select("-password")

  return res.status(200)
  .json(new ApiResponse(200, updatedUser,"Account details updated successfully"))

})

const updateUserAvatar = asyncHandler(async (req,res) => {
     
 const avatarLocalPath = req.file?.path

 if (!avatarLocalPath){
  throw new apiError(400, " Avatar file is missing")
 }

const avatar = await uploadOnCloudinary(avatarLocalPath)

if(!avatar.url){
   throw new apiError(400, "Error while uploading on avatar")
}

   const User = await user.findByIdAndUpdate(
    req.User?._id,
    {

      $set:{
        avatar: avatar.url
      }
    },{new: true}
   ).select("-password")

    return res.status(200)
   .json(
    new ApiResponse(200, User, "Avatar image updated successfully")
   )

})

const updateUserCoverImage = asyncHandler(async (req,res) => {
     
 const coverImageLocalPath = req.file?.path

 if (!coverImageLocalPath){
  throw new apiError(400, " Cover image file is missing")
 }

const coverImage = await uploadOnCloudinary(coverImageLocalPath)

if(!coverImage.url){
   throw new apiError(400, "Error while uploading on avatar")
}

  const User = await user.findByIdAndUpdate(
    req.User?._id,
    {

      $set:{
        coverImage: coverImage.url
      }
    },{new: true}
   ).select("-password")

   return res.status(200)
   .json(
    new ApiResponse(200, User, "Cover image updated successfully")
   )
})


const getUserChannelProfile = asyncHandler(async (req,res) => {
   const {username} = req.params

   if(!username?.trim()){
    throw new apiError(400,"username is missing")
   }

   const channel = await user.aggregate([
    {
      $match: {
        username: username?.toLowerCase()
      }
    },
    {
       $lookup:{
        from: "subscription",
        localField:"_id",
        foreignField:"channel",
        as:"subscribers"
       }
    },
    {
      $lookup:{
         from: "subscriptions",
         localField:"_id",
         foreignField:"subscriber",
         as:"subscribedTo  "
      }
    },
    {
      $addFields:{
          subscribersCount:{
            $size: "$subscribers"
          },
          channelsSubscribedToCount:{
            $size: "$subscribedTo"
          },
          isSubscribed:{
              $cond:{
                if: {$in: [req.USer?._id,"$subscribers.subscriber"]},
                then: true,
                else: false
              }
          }
      }
    },
    {
        $project: {
          fullname:1,
          username:1,
          subscribersCount:1,
          channelsSubscribedToCount:1,
          isSubscribed:1,
          avatar:1,
          coverImage:1,
          email:1,

        }
    }
   ])
 
   if(!channel?.length){
    throw new apiError(404,"channel doed not exists")
   }

   return res
   .status(200)
   .json(
    new ApiResponse(200, channel[0],"User channel fetched successfully")
   )

})


const getWatchHistory = asyncHandler(async(req,res) => {
  const User = await user.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.User._id)
      }
    },
    {
      $lookup:{
        from: "videos",
        localField:"watchHistory",
        foreignField:"_id",
        as: "watchHistory",
        pipeline:[
          {
               $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as:"owner",
                pipeline:[
                  {
                    $project: {
                      fullname:1,
                      username:1,
                      avatar:1
                    }
                  }
                ]
               }
          },{
            $addFields:{
              owner:{
                $first:"$owner"
              }
            }
          }
        ]
      }
    }
  ])

  return res.status(200)
  .json(new ApiResponse(200,user[0].watchHistory,
    "Watch history fetched successfully"
  ))
})

   

export {registerUser , loginUser, logoutUser,refreshAccessToken, changeCurrentPassword, getCurrentUser,updateAccountDetails,updateUserAvatar, updateUserCoverImage,getUserChannelProfile,getWatchHistory};
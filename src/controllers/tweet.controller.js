import mongoose, { isValidObjectId } from "mongoose"
import {Tweet, Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {
    //TODO: create tweet
    //get tweet content from the body
    //check if content exist
    //create new tweet with its owner
    //return response

    const {content} = req.body

    if(!content?.trim()){
        throw new ApiError(400, "tweet message cannot be empty")
    }

    const tweet = await Tweet.create({
        owner: req.user._id,
        content: content.trim()
    })

    if (!tweet) {
        throw new ApiError(400, "error in tweet creation")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, tweet, "tweet created successfully")
            )
})  

const getUserTweets = asyncHandler(async (req, res) => {
    // TODO: get user tweets

    const userId = req.params.userId
    const allTweets = await Tweet.aggregate([
        {
            $match:{
                owner: new mongoose.Types.ObjectId(userId)
            }
        }
    ])

    if(allTweets.length === 0){
        return res.json(new ApiResponse(200, [], "no tweets to show"))
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, allTweets, "all tweets fetched successfully")
            )
})

const updateTweet = asyncHandler(async (req, res) => {
    //TODO: update tweet
    const tweetId = req.params.tweetId
    const {content} = req.body


    if(!content?.trim()){
        throw new ApiError(400, "tweet cannot be empty")
    }

    const tweet = await Tweet.findOneAndUpdate(
        {
            _id: new mongoose.Types.ObjectId(tweetId),
            owner: req.user._id
        },
        {
            $set:{
                content: content.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }
    )

    if(!tweet){
        throw new ApiError(404, "tweet not found")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, tweet, "Tweet updated successfully")
            )

})

const deleteTweet = asyncHandler(async (req, res) => {
    //TODO: delete tweet
    const tweetId = req.params.tweetId

    const deleteTweet = await Tweet.deleteOne(
        {
            _id: new mongoose.Types.ObjectId(tweetId),
            owner: req.user._id
        }
    )

    if(deleteTweet.deletedCount === 0){
        throw new ApiError(404, "tweet not found")
    }

    return res
            .status(200)
            .json(
                new ApiResponse(200, {}, "tweet deleted successfully")
            )
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}